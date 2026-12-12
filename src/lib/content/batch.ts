import { type SQL, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departures, programs, quotaHistory, stateChanges } from "../../db/schema";
import { requiredText } from "../operations/audit";
import { addMovement } from "../operations/quota";
import { type NewDeparture, initializeDepartureOperations, isQuota, parseDepartureInput, publicationConflict } from "./departures";
import { type ContentError, MANUAL_STATES, VALIDATION } from "./programs";
import type { Target } from "./promotions";

// Server-only. Spec 009 R6, R7 and R8 (RF-64, RF-65). Callers check permissions first (permissions.ts).
// Every function runs in 1 transaction: all targets change or none (ADR-005 version check on each).

const CONFLICT: ContentError = { error: "conflict" };
/** Reason logged in state_changes when a quick add publishes (spec 009 §6). */
export const QUICK_ADD_REASON = "Alta rápida";

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
const selected = { id: departures.id, version: departures.version, quota: departures.quota, state: departures.state, lastSeats: departures.lastSeats };
const returned = { id: departures.id, version: departures.version };
const bump = (actor: string) => ({ updatedBy: actor, version: sql`${departures.version} + 1` });

/** Locks the targets in id order (delete.ts reuses it for R6 «Eliminar»); null (conflict) unless every one exists with the version the editor saw. */
export async function lock(tx: Tx, targets: Target[]) {
  const ids = targets.map(({ id }) => id);
  const rows = await tx.select(selected).from(departures).where(inArray(departures.id, ids)).orderBy(asc(departures.id)).for("update");
  const seen = new Map(rows.map((row) => [row.id, row.version]));
  return rows.length === targets.length && targets.every(({ id, version }) => seen.get(id) === version) ? { ids, rows } : null;
}

class QuotaBatchError extends Error {
  constructor(readonly result: ContentError) {
    super(result.error);
  }
}

/** Spec 016 R4: change available quota via Operations, atomically for every selected departure. */
export async function updateQuotas(targets: Target[], quota: unknown, reason: unknown, lastSeats: boolean | undefined, actor: string) {
  if (!isQuota(quota) || !requiredText(reason, 380)) return VALIDATION;
  try {
    return await getDb().transaction(async (tx) => {
      const locked = await lock(tx, targets);
      if (!locked) return CONFLICT;
      const updated: { id: string; version: number }[] = [];
      for (const row of locked.rows) {
        const delta = quota - row.quota;
        let version = row.version;
        if (delta !== 0) {
          const result = await addMovement({
            departureId: row.id, version, delta, kind: delta > 0 ? "ampliacion" : "devuelto", reason, origin: "cms",
          }, tx);
          if ("error" in result) throw new QuotaBatchError(result);
          version = result.version;
        }
        if (lastSeats !== undefined && lastSeats !== row.lastSeats) {
          await tx.update(departures).set({ lastSeats, ...(delta === 0 ? bump(actor) : {}) }).where(eq(departures.id, row.id));
          if (delta === 0) version++;
        }
        updated.push({ id: row.id, version });
      }
      return { departures: updated };
    });
  } catch (error) {
    if (error instanceof QuotaBatchError) return error.result;
    throw error;
  }
}

/** R7: retires all with the same reason (trimmed, not blank), 1 `manual` state_changes row each. Blank reason or any already retired: validation, nothing changes. */
export async function retireDepartures(targets: Target[], reason: unknown, actor: string) {
  const why = typeof reason === "string" ? reason.trim() : "";
  if (!why) return VALIDATION;
  return getDb().transaction(async (tx) => {
    const locked = await lock(tx, targets);
    if (!locked) return CONFLICT;
    if (locked.rows.some((row) => row.state === "retirado")) return VALIDATION;
    const set = { state: "retirado" as const, ...bump(actor) };
    const updated = await tx.update(departures).set(set).where(inArray(departures.id, locked.ids)).returning(returned);
    await tx.insert(stateChanges).values(locked.rows.map((row) => ({
      entity: "departure" as const, entityId: row.id, fromState: row.state, toState: "retirado" as const, reason: why, source: "manual" as const,
      actor, createdBy: actor, updatedBy: actor,
    })));
    return { departures: updated };
  });
}

/** R3/R7 (ADR-005): single departure manual state change with FOR UPDATE version check and 1 `manual` state_changes row. */
export async function setDepartureStateVersioned(id: string, version: number, state: unknown, reason: unknown, actor: string) {
  const target = MANUAL_STATES.find((candidate) => candidate === state);
  const why = typeof reason === "string" ? reason.trim() : "";
  if (!target || !why) return VALIDATION;
  const departureId = id.toLowerCase();
  return getDb().transaction(async (tx) => {
    const locked = await lock(tx, [{ id: departureId, version }]);
    if (!locked) return CONFLICT;
    const [current] = locked.rows;
    if (target === "publicado") {
      const conflict = await publicationConflict(tx, departureId);
      if (conflict) return conflict;
    }
    if (current.state === target) return VALIDATION;
    const [updated] = await tx.update(departures).set({ state: target, ...bump(actor) }).where(eq(departures.id, departureId)).returning({ version: departures.version });
    await tx.insert(stateChanges).values({
      entity: "departure", entityId: departureId, fromState: current.state, toState: target, reason: why, source: "manual",
      actor, createdBy: actor, updatedBy: actor,
    });
    return updated;
  });
}

/** R8: 1 or more distinct dates plus the shared fields of parseDepartureInput("create"); any invalid date or field: null. */
function parseQuickDepartures(dates: unknown, common: unknown): NewDeparture[] | null {
  if (!Array.isArray(dates) || dates.length === 0 || new Set(dates).size !== dates.length) return null;
  if (typeof common !== "object" || common === null || Array.isArray(common) || "date" in common) return null;
  const inputs = dates.map((date: unknown) => parseDepartureInput({ ...common, date }, "create"));
  return inputs.every((input) => input !== null) ? inputs : null;
}

/**
 * R8 «Añadir salida rápida» (spec 009 §6): `dates` "YYYY-MM-DD" (1+, distinct) plus `common` fields of createDeparture except `date`.
 * Creates all in borrador, or publicado with 1 state_changes row each (QUICK_ADD_REASON). Any invalid date or field: validation, nothing created.
 */
export function createDepartures(programId: string, dates: unknown, common: unknown, publish: boolean, actor: string) {
  return quickAdd(eq(programs.id, programId), dates, common, publish, actor);
}

/** R8/R21 (enmienda 1): quick add by MTPE code; a code no program has is validation and nothing is created. */
export function createDeparturesByCode(code: number, dates: unknown, common: unknown, publish: boolean, actor: string) {
  return quickAdd(eq(programs.mtpeCode, code), dates, common, publish, actor);
}

/** Finds and share-locks the program (`which`) in the same transaction as the inserts (spec 009 §6). */
async function quickAdd(which: SQL, dates: unknown, common: unknown, publish: boolean, actor: string) {
  const inputs = parseQuickDepartures(dates, common);
  if (!inputs) return VALIDATION;
  return getDb().transaction(async (tx) => {
    const [program] = await tx.select({ id: programs.id }).from(programs).where(which).for("share");
    if (!program) return VALIDATION;
    const state = publish ? ("publicado" as const) : ("borrador" as const);
    const values = inputs.map((input) => ({ ...input, programId: program.id, state, createdBy: actor, updatedBy: actor }));
    const created = await tx.insert(departures).values(values).returning({ ...returned, quota: departures.quota });
    await initializeDepartureOperations(tx, created, actor);
    await tx.insert(quotaHistory).values(created.map((row) => ({
      departureId: row.id, oldQuota: null, newQuota: row.quota, source: "manual" as const, actor, createdBy: actor, updatedBy: actor,
    })));
    if (publish) {
      await tx.insert(stateChanges).values(created.map((row) => ({
        entity: "departure" as const, entityId: row.id, fromState: "borrador" as const, toState: state, reason: QUICK_ADD_REASON,
        source: "manual" as const, actor, createdBy: actor, updatedBy: actor,
      })));
    }
    return { departures: created.map(({ id, version }) => ({ id, version })) };
  });
}
