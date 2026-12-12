import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departures, programs, quotaHistory, stateChanges } from "../../db/schema";
import { type ContentError, MANUAL_STATES, VALIDATION } from "./programs";
import { MAX_RETIREMENT_LEAD_DAYS } from "./rules";
import { addDays, hoursSince } from "./time";

// Server-only. Spec 002 R6, R9 (ADR-005), R10, R11 and R12. Callers check permissions first (permissions.ts).

const CONFLICT: ContentError = { error: "conflict" };
const MAX_INT = 2_147_483_647; // PostgreSQL integer, else 22003
const MAX_MONEY = 99_999_999.99; // numeric(10, 2)

type Row = typeof departures.$inferInsert;
type Editable = Pick<Row, "date" | "retirementLeadDays" | "priceCondition" | "priority" | "quotaVisible" | "lastSeats" | "lastSeatsThreshold" | "priceDouble" | "pricePrevious">;
export type DepartureInput = Partial<Editable>;
/** `quota` is only accepted on create; later changes go through updateQuota so they always leave history (R10). */
export type NewDeparture = DepartureInput & Pick<Editable, "date" | "quotaVisible" | "priceDouble"> & { quota?: number | null };

const BAD = Symbol("bad");
type Parser = (value: unknown) => unknown;

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_INT;
const countOrNull: Parser = (value) => (value === null || isCount(value) ? value : BAD);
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
  lastSeatsThreshold: countOrNull,
  priceDouble: price,
  pricePrevious: (value) => (value === null ? null : price(value)),
  quota: countOrNull,
};
const REQUIRED_ON_CREATE = ["date", "quotaVisible", "priceDouble"];

export const isQuota = (value: unknown): value is number | null => value === null || isCount(value);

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

/** New departure in `borrador`. An initial quota is a change from "not reported", so it is logged too (R10). */
export function createDeparture(programId: string, input: NewDeparture, actor: string) {
  return getDb().transaction(async (tx) => {
    const [program] = await tx.select({ id: programs.id }).from(programs).where(eq(programs.id, programId)).for("share");
    if (!program) return VALIDATION;
    const [created] = await tx
      .insert(departures)
      .values({ ...input, programId, createdBy: actor, updatedBy: actor })
      .returning({ id: departures.id, version: departures.version, quota: departures.quota });
    if (created.quota !== null) {
      await tx.insert(quotaHistory).values({
        departureId: created.id, oldQuota: null, newQuota: created.quota, source: "manual", actor, createdBy: actor, updatedBy: actor,
      });
    }
    return { id: created.id, version: created.version };
  });
}

/** ADR-005: writes only if `version` is still current; otherwise nothing changes and the result is a conflict. */
export async function updateDeparture(id: string, version: number, input: DepartureInput, actor: string) {
  const [updated] = await getDb()
    .update(departures)
    .set({ ...input, updatedBy: actor, version: sql`${departures.version} + 1` })
    .where(and(eq(departures.id, id), eq(departures.version, version)))
    .returning({ version: departures.version });
  return updated ?? CONFLICT;
}

/**
 * R10: new quota and its history row in one transaction, with ADR-005 version check.
 * `actor` is a user id for `manual` and a process name for `drive` (then the audit columns stay null).
 * Same quota as stored: nothing is written and the current version comes back.
 */
export function updateQuota(id: string, version: number, quota: number | null, source: "manual" | "drive", actor: string) {
  const userId = source === "manual" ? actor : null;
  return getDb().transaction(async (tx) => {
    const [current] = await tx
      .select({ quota: departures.quota, version: departures.version })
      .from(departures)
      .where(eq(departures.id, id))
      .for("update");
    if (!current || current.version !== version) return CONFLICT;
    if (current.quota === quota) return { version };
    const [updated] = await tx
      .update(departures)
      .set({ quota, updatedBy: userId, version: sql`${departures.version} + 1` })
      .where(and(eq(departures.id, id), eq(departures.version, version)))
      .returning({ version: departures.version });
    if (!updated) return CONFLICT;
    await tx.insert(quotaHistory).values({
      departureId: id, oldQuota: current.quota, newQuota: quota, source, actor, createdBy: userId, updatedBy: userId,
    });
    return updated;
  });
}

/** Current instant, read through time.ts (the only module that reads the clock, spec §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));

/** R11 «Revisar»: renews quota_reviewed_at without touching the quota; ADR-005 version check and bump. */
export async function reviewQuota(id: string, version: number, actor: string) {
  const [reviewed] = await getDb()
    .update(departures)
    .set({ quotaReviewedAt: now(), updatedBy: actor, version: sql`${departures.version} + 1` })
    .where(and(eq(departures.id, id), eq(departures.version, version)))
    .returning({ version: departures.version, quotaReviewedAt: departures.quotaReviewedAt });
  return reviewed ?? CONFLICT;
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
