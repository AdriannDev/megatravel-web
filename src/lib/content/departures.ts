import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { recordCmsAudit, recordCmsAudits } from "../admin/audit";
import { departureOperations, departures, programs, quotaHistory, stateChanges } from "../../db/schema";
import type { OperationsTx } from "../operations/audit";
import { type ContentError, MANUAL_STATES, VALIDATION } from "./programs";
import { MAX_RETIREMENT_LEAD_DAYS } from "./rules";
import { addDays } from "./time";

// Server-only. Spec 002 R6, R9 (ADR-005), R10, R11 and R12. Callers check permissions first (permissions.ts).

const CONFLICT: ContentError = { error: "conflict" };
const CLOSED_OPERATION = {
  error: "conflict",
  message: "La salida está cerrada o anulada. Reábrela en Operaciones antes de publicarla.",
} as const;
const MAX_INT = 2_147_483_647; // PostgreSQL integer, else 22003
const MAX_MONEY = 99_999_999.99; // numeric(10, 2)

type Row = typeof departures.$inferInsert;
type Editable = Pick<Row, "date" | "retirementLeadDays" | "priceCondition" | "priority" | "quotaVisible" | "lastSeats" | "priceDouble" | "pricePrevious">;
export type DepartureInput = Partial<Editable>;
export type NewDeparture = DepartureInput & Pick<Editable, "date" | "quotaVisible" | "priceDouble"> & { quota: number };

const BAD = Symbol("bad");
type Parser = (value: unknown) => unknown;

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_INT;
export const isQuota = (value: unknown): value is number => isCount(value) && value <= 9999;
const flag: Parser = (value) => (typeof value === "boolean" ? value : BAD);
// Money arrives as a number with at most 2 decimals and is stored as numeric text.
const price: Parser = (value) =>
  typeof value === "number" && value >= 0 && value <= MAX_MONEY && Math.abs(value * 100 - Math.round(value * 100)) < 1e-6
    ? value.toFixed(2)
    : BAD;
// Calendar date "YYYY-MM-DD" that exists: addDays normalises 2027-02-30 to another day.
const isoDate: Parser = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value ? value : BAD;

const PARSERS: Record<keyof Editable | "quota", Parser> = {
  date: isoDate,
  retirementLeadDays: (value) => isCount(value) && value <= MAX_RETIREMENT_LEAD_DAYS ? value : BAD,
  priceCondition: (value) => typeof value === "string" && value.trim() ? value.trim() : BAD,
  priority: (value) => value === null || (isCount(value) && value > 0) ? value : BAD,
  quotaVisible: flag,
  lastSeats: flag,
  priceDouble: price,
  pricePrevious: (value) => (value === null ? null : price(value)),
  quota: (value) => isQuota(value) ? value : BAD,
};
const REQUIRED_ON_CREATE = ["date", "quotaVisible", "priceDouble", "quota"];

/** Validates editor data by hand, as programs.ts does. Unknown keys, and `quota` on update, are rejected. */
export function parseDepartureInput(raw: unknown, mode: "create"): NewDeparture | null;
export function parseDepartureInput(raw: unknown, mode: "update"): DepartureInput | null;
export function parseDepartureInput(raw: unknown, mode: "create" | "update"): DepartureInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const input: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!Object.hasOwn(PARSERS, key) || (mode === "update" && key === "quota")) return null;
    const parsed = PARSERS[key as keyof typeof PARSERS](value);
    if (parsed === BAD) return null;
    input[key] = parsed;
  }
  const complete = mode === "create" ? REQUIRED_ON_CREATE.every((key) => key in input) : Object.keys(input).length > 0;
  return complete ? input : null;
}

export async function initializeDepartureOperations(tx: OperationsTx, rows: { id: string; quota: number }[], actor: string) {
  if (!rows.length) return;
  await tx.insert(departureOperations).values(rows.map(({ id, quota }) => ({
    departureId: id, initialQuota: quota, type: "bloqueo" as const, opState: "abierta" as const, createdBy: actor, updatedBy: actor,
  })));
  await recordCmsAudits(tx, rows.map(({ id: entityId }) => ({
    entity: "departure", entityId, actor, action: "alta", summary: { fields: REQUIRED_ON_CREATE },
  })));
}

/** New departure in `borrador`, with its initial quota and history. */
export async function createDeparture(programId: string, input: NewDeparture, actor: string, transaction?: OperationsTx) {
  if (!isQuota(input.quota)) return VALIDATION;
  const run = async (tx: OperationsTx) => {
    const [program] = await tx.select({ id: programs.id }).from(programs).where(eq(programs.id, programId)).for("share");
    if (!program) return VALIDATION;
    const [created] = await insertDraftDepartures(tx, programId, [input], actor);
    return { id: created.id, version: created.version };
  };
  return transaction ? run(transaction) : getDb().transaction(run);
}

async function insertDraftDepartures(tx: OperationsTx, programId: string, rows: NewDeparture[], actor: string) {
  const created = await tx.insert(departures)
    .values(rows.map((row) => ({ ...row, programId, createdBy: actor, updatedBy: actor })))
    .returning({ id: departures.id, version: departures.version, quota: departures.quota });
  await initializeDepartureOperations(tx, created, actor);
  await tx.insert(quotaHistory).values(created.map(({ id, quota }) => ({
    departureId: id, oldQuota: null, newQuota: quota, source: "manual" as const, actor, createdBy: actor, updatedBy: actor,
  })));
  return created;
}

export function parseWordDepartures(raw: unknown): NewDeparture[] | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  const departures: NewDeparture[] = [];
  for (const row of raw) {
    if (typeof row !== "object" || row === null || Array.isArray(row) ||
      Object.keys(row).some((key) => key !== "date" && key !== "priceDouble")) return null;
    const input = parseDepartureInput({ ...row, quota: 0, quotaVisible: true }, "create");
    if (!input) return null;
    departures.push(input);
  }
  return departures;
}

/** The caller holds the program lock or has just inserted the program in this transaction. */
export async function importWordDepartures(tx: OperationsTx, programId: string, rows: NewDeparture[], actor: string) {
  const dates = [...new Set(rows.map(({ date }) => date))];
  const existing = await tx.select({ date: departures.date, priceDouble: departures.priceDouble }).from(departures)
    .where(and(eq(departures.programId, programId), inArray(departures.date, dates)));
  const prices = new Map<string, Set<string>>();
  for (const { date, priceDouble } of existing) {
    const values = prices.get(date) ?? new Set<string>();
    values.add(priceDouble);
    prices.set(date, values);
  }
  const skipped: { date: string; priceDiffers: boolean }[] = [];
  const pending: NewDeparture[] = [];
  for (const row of rows) {
    const { date, priceDouble } = row;
    const values = prices.get(date);
    if (values) {
      skipped.push({ date, priceDiffers: values.size > 1 || !values.has(priceDouble) });
    } else {
      prices.set(date, new Set([priceDouble]));
      pending.push(row);
    }
  }
  if (pending.length) await insertDraftDepartures(tx, programId, pending, actor);
  return { created: pending.length, skipped };
}

export function saveWordDepartures(programId: string, version: number, rows: NewDeparture[], actor: string) {
  return getDb().transaction(async (tx) => {
    const [program] = await tx.select({ version: programs.version }).from(programs)
      .where(eq(programs.id, programId)).for("update");
    if (!program || program.version !== version) return CONFLICT;
    const result = await importWordDepartures(tx, programId, rows, actor);
    if (!result.created) return { ...result, version };
    const nextVersion = version + 1;
    await tx.update(programs).set({ version: nextVersion, updatedBy: actor }).where(eq(programs.id, programId));
    return { ...result, version: nextVersion };
  });
}

/** ADR-005: writes only if `version` is still current; otherwise nothing changes and the result is a conflict. */
export function updateDeparture(id: string, version: number, input: DepartureInput, actor: string, transaction?: OperationsTx) {
  const run = async (tx: OperationsTx) => {
    const [updated] = await tx.update(departures)
      .set({ ...input, updatedBy: actor, version: sql`${departures.version} + 1` })
      .where(and(eq(departures.id, id), eq(departures.version, version)))
      .returning({ version: departures.version });
    if (!updated) return CONFLICT;
    await recordCmsAudit(tx, { entity: "departure", entityId: id, actor, action: "cambio", summary: { fields: Object.keys(input) } });
    return updated;
  };
  return transaction ? run(transaction) : getDb().transaction(run);
}

/** Read after locking the departure, which also serializes Operations state changes. */
export async function publicationConflict(tx: OperationsTx, id: string) {
  const [operation] = await tx.select({ state: departureOperations.opState }).from(departureOperations)
    .where(eq(departureOperations.departureId, id));
  return operation?.state === "cerrada" || operation?.state === "anulada" ? CLOSED_OPERATION : null;
}

/** R6: manual retire or republish of a departure, logged in state_changes as `manual` (same flow as setProgramState). */
export function setDepartureState(id: string, state: (typeof MANUAL_STATES)[number], reason: string, actor: string) {
  return getDb().transaction(async (tx) => {
    const [current] = await tx
      .select({ state: departures.state, version: departures.version })
      .from(departures)
      .where(eq(departures.id, id))
      .for("update");
    if (!current) return CONFLICT;
    if (state === "publicado") {
      const conflict = await publicationConflict(tx, id);
      if (conflict) return conflict;
    }
    if (current.state === state) return VALIDATION;
    const [updated] = await tx
      .update(departures)
      .set({ state, updatedBy: actor, version: sql`${departures.version} + 1` })
      .where(and(eq(departures.id, id), eq(departures.version, current.version)))
      .returning({ version: departures.version });
    if (!updated) return CONFLICT;
    await tx.insert(stateChanges).values({
      entity: "departure", entityId: id, fromState: current.state, toState: state, reason, source: "manual", actor,
      createdBy: actor, updatedBy: actor,
    });
    return updated;
  });
}
