import { type SQL, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departureOperations, departures, programs, promotions, quotaHistory, stateChanges } from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import { requiredText } from "../operations/audit";
import { addMovement, minimumQuotaMessage, quotaBalance } from "../operations/quota";
import { type NewDeparture, initializeDepartureOperations, isQuota, parseDepartureInput, publicationConflict } from "./departures";
import { type ContentError, MANUAL_STATES, VALIDATION, isId } from "./programs";
import type { Target } from "./promotions";

// Server-only. Spec 009 R6, R7 and R8 (RF-64, RF-65). Callers check permissions first (permissions.ts).
// Every function runs in 1 transaction: all targets change or none (ADR-005 version check on each).

const CONFLICT: ContentError = { error: "conflict" };
/** Reason logged in state_changes when a quick add publishes (spec 009 §6). */
export const QUICK_ADD_REASON = "Alta rápida";
/** Reason logged in state_changes when the Salidas batch bar publishes (spec 018 T3). */
export const PUBLISH_REASON = "Publicación en lote desde el Panel";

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
  constructor(readonly result: ContentError | { error: "quota_below_sold"; sold: number; message: string }) {
    super(result.error);
  }
}

/** Spec 025 R8: set total quota via Operations, atomically for every selected departure. */
export async function updateQuotas(targets: Target[], quota: unknown, reason: unknown, lastSeats: boolean | undefined, actor: string) {
  if (!isQuota(quota) || !requiredText(reason, 380)) return VALIDATION;
  try {
    return await getDb().transaction(async (tx) => {
      const locked = await lock(tx, targets);
      if (!locked) return CONFLICT;
      const updated: { id: string; version: number }[] = [];
      for (const row of locked.rows) {
        const [operation] = await tx.select({ initialQuota: departureOperations.initialQuota })
          .from(departureOperations).where(eq(departureOperations.departureId, row.id));
        if (!operation && quota !== row.quota) throw new QuotaBatchError(CONFLICT);
        const { current, sold, held } = operation
          ? await quotaBalance(tx, row.id, operation.initialQuota)
          : { current: row.quota, sold: 0, held: 0 };
        const occupied = sold + held;
        if (quota < occupied) throw new QuotaBatchError({
          error: "quota_below_sold", sold, message: minimumQuotaMessage(occupied),
        });
        const delta = quota - current;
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
          await recordCmsAudit(tx, { entity: "departure", entityId: row.id, actor, action: "cambio", summary: { fields: ["lastSeats"] } });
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

/** Spec 018 T3: publishes every target atomically; any already published is validation, any closed or cancelled in Operations is the 016 conflict. */
export async function publishDepartures(targets: Target[], actor: string) {
  return getDb().transaction(async (tx) => {
    const locked = await lock(tx, targets);
    if (!locked) return CONFLICT;
    if (locked.rows.some((row) => row.state === "publicado")) return VALIDATION;
    for (const { id } of locked.rows) {
      const conflict = await publicationConflict(tx, id);
      if (conflict) return conflict;
    }
    const updated = await tx.update(departures).set({ state: "publicado", ...bump(actor) }).where(inArray(departures.id, locked.ids)).returning(returned);
    await tx.insert(stateChanges).values(locked.rows.map((row) => ({
      entity: "departure" as const, entityId: row.id, fromState: row.state, toState: "publicado" as const, reason: PUBLISH_REASON, source: "manual" as const,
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

type QuickDepartureOverrides = {
  priceDouble?: number; pricePrevious?: number | null; quota?: number; promotionId?: string | null;
  priceCondition?: string; priority?: number | null; retirementLeadDays?: number;
};
export type QuickDepartureDate = string | ({ date: string } & QuickDepartureOverrides);
export type QuickDepartureCommon = QuickDepartureOverrides & { quotaVisible: boolean; lastSeats?: boolean };
type QuickDeparture = NewDeparture & { promotionId?: string | null };

/** Shared and per-row fields use the same departure parser after applying overrides. */
function parseQuickDepartures(dates: unknown, common: unknown): QuickDeparture[] | null {
  if (!Array.isArray(dates) || dates.length === 0) return null;
  if (typeof common !== "object" || common === null || Array.isArray(common) || "date" in common) return null;
  const seen = new Set<string>();
  const inputs: QuickDeparture[] = [];
  for (const entry of dates as unknown[]) {
    const row = typeof entry === "string" ? { date: entry } : entry;
    if (typeof row !== "object" || row === null || Array.isArray(row) || !Object.hasOwn(row, "date") || "quotaVisible" in row || "lastSeats" in row) return null;
    const { promotionId, ...fields } = { ...common, ...row } as Record<string, unknown>;
    const input = parseDepartureInput(fields, "create");
    if (!input || seen.has(input.date) || (promotionId !== undefined && promotionId !== null && !isId(promotionId))) return null;
    seen.add(input.date);
    inputs.push({ ...input, promotionId: promotionId?.toLowerCase() ?? null });
  }
  return inputs;
}

/**
 * R8 «Añadir salida rápida»: one or more distinct dates, each with optional overrides of the shared fields.
 * Creates all in borrador, or publicado with 1 state_changes row each (QUICK_ADD_REASON). Any invalid date or field: validation, nothing created.
 */
export function createDepartures(programId: string, dates: unknown, common: unknown, publish: boolean, actor: string, canAssignPromotion = false) {
  return quickAdd(eq(programs.id, programId), dates, common, publish, actor, canAssignPromotion);
}

/** R8/R21 (enmienda 1): quick add by MTPE code; a code no program has is validation and nothing is created. */
export function createDeparturesByCode(code: number, dates: unknown, common: unknown, publish: boolean, actor: string, canAssignPromotion = false) {
  return quickAdd(eq(programs.mtpeCode, code), dates, common, publish, actor, canAssignPromotion);
}

/** Finds and share-locks the program (`which`) in the same transaction as the inserts (spec 009 §6). */
async function quickAdd(which: SQL, dates: unknown, common: unknown, publish: boolean, actor: string, canAssignPromotion: boolean) {
  const inputs = parseQuickDepartures(dates, common);
  if (!inputs) return VALIDATION;
  const promotionIds = [...new Set(inputs.flatMap(({ promotionId }) => promotionId ? [promotionId] : []))];
  if (promotionIds.length > 0 && !canAssignPromotion) return { error: "forbidden" } satisfies ContentError;
  return getDb().transaction(async (tx) => {
    const [program] = await tx.select({ id: programs.id }).from(programs).where(which).for("share");
    if (!program) return VALIDATION;
    if (promotionIds.length > 0) {
      const linked = await tx.select({ id: promotions.id }).from(promotions).where(inArray(promotions.id, promotionIds))
        .orderBy(promotions.id).for("key share");
      if (linked.length !== promotionIds.length) return VALIDATION;
    }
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
