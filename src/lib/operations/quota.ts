import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { bookings, departureOperations, departures, operationState, operationType, passengers, quotaHistory, quotaMovementKind, quotaMovementOrigin, quotaMovements, settings, stateChanges } from "../../db/schema";
import { invalidatePublicCatalog } from "../content/cache";
import { parseDepartureInput } from "../content/departures";
import { isId, VALIDATION } from "../content/programs";
import { retirementDate } from "../content/rules";
import { todayIn } from "../content/time";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, optionalText, recordAudit, requiredText, validTarget, versionedBy, type OperationsTx } from "./audit";

type Operation = typeof departureOperations.$inferSelect;
type Movement = typeof quotaMovements.$inferSelect;
type Departure = typeof departures.$inferSelect;
type MovementInput = Pick<Movement, "departureId" | "kind" | "delta" | "reason"> &
  ({ origin: "cms"; version: number } | { origin?: "operaciones"; version?: never });
type OperationInput = { departureId: string; version: number; internalPrice?: number | null } &
  Partial<Pick<Operation, "type" | "initialQuota" | "lastSeatsThreshold" | "airLeadDays" | "ptLeadDays" | "pt" | "ptQty">>;
type StateInput = Pick<Operation, "departureId" | "opState" | "version"> & { reason?: string | null };

const MAX_QUOTA = 9999;
const isCount = (value: unknown) => value === undefined || value === null ||
  (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 2_147_483_647);
const stamps = (actor: string) => ({ createdBy: actor, updatedBy: actor });

export async function quotaBalance(tx: OperationsTx, departureId: string, initialQuota: number) {
  const movements = tx.select({ delta: sql<number>`coalesce(sum(${quotaMovements.delta}), 0)`.mapWith(Number).as("delta") })
    .from(quotaMovements).where(eq(quotaMovements.departureId, departureId)).as("movement_totals");
  const seats = tx.select({ sold: sql<number>`count(*)`.mapWith(Number).as("sold") })
    .from(passengers).innerJoin(bookings, eq(passengers.bookingId, bookings.id))
    .where(and(eq(bookings.departureId, departureId), eq(bookings.status, "activa"), eq(bookings.kind, "reserva"), eq(passengers.status, "activo"))).as("sales");
  const holds = tx.select({ held: sql<number>`coalesce(sum(${bookings.heldSeats}), 0)`.mapWith(Number).as("held") })
    .from(bookings).where(and(eq(bookings.departureId, departureId), eq(bookings.status, "activa"), eq(bookings.kind, "separacion"))).as("holds");
  const [{ delta, sold, held }] = await tx.select({ delta: movements.delta, sold: seats.sold, held: holds.held })
    .from(movements).crossJoin(seats).crossJoin(holds);
  return { current: initialQuota + delta, sold, held };
}

export function minimumQuotaMessage(occupied: number) {
  return `El cupo total no puede ser menor que los vendidos y separados (${occupied})`;
}

export function insufficientSeatsMessage(available: number) {
  if (available <= 0) return "No quedan cupos en esta salida";
  if (available === 1) return "Solo queda 1 cupo en esta salida";
  return `Solo quedan ${available} cupos en esta salida`;
}

/** The caller owns the transaction and invalidates the public catalog after it commits. */
export async function recalculateQuota(tx: OperationsTx, departureId: string, actorId: string): Promise<number> {
  const locked = await lockOperation(tx, departureId);
  if (!locked) throw new Error("Cannot recalculate quota without an operation");
  const { departure, operation } = locked;
  const { current, sold, held } = await quotaBalance(tx, departureId, operation.initialQuota);
  const quota = current - sold - held;
  if (quota < 0 || current > MAX_QUOTA) throw new RangeError("Available quota is out of range");
  await tx.update(departures).set({ quota, ...versionedBy(actorId, departure.version) }).where(eq(departures.id, departureId));
  if (quota !== departure.quota) {
    await tx.insert(quotaHistory).values({
      departureId, oldQuota: departure.quota, newQuota: quota, actor: actorId, source: "operaciones", ...stamps(actorId),
    });
  }
  return quota;
}

/** For an existing transaction, the caller invalidates the public catalog after committing quota changes. */
export async function addMovement(input: MovementInput, transaction?: OperationsTx) {
  const actor = await operationActor("operations.movements");
  if (!actor) return FORBIDDEN;
  const { departureId, version, kind, delta, reason, origin = "operaciones" } = input;
  const sign = { ampliacion: 1, devuelto: -1, no_devuelto: 0 };
  if (!isId(departureId) || (origin === "cms" && !validTarget(departureId, version)) || !quotaMovementKind.enumValues.includes(kind) ||
      !quotaMovementOrigin.enumValues.includes(origin) || !requiredText(reason, 380) ||
      !Number.isInteger(delta) || Math.abs(delta) > MAX_QUOTA || Math.sign(delta) !== sign[kind]) return VALIDATION;

  async function write(tx: OperationsTx, actorId: string) {
    const locked = await lockOperation(tx, departureId);
    if (!locked || (origin === "cms" && locked.departure.version !== version)) return CONFLICT;
    const { current, sold, held } = await quotaBalance(tx, departureId, locked.operation.initialQuota);
    const total = current + delta;
    if (origin === "operaciones" && total < sold + held) {
      return { ...VALIDATION, message: insufficientSeatsMessage(current - sold - held) };
    }
    if (total < 0 || total > MAX_QUOTA) return VALIDATION;
    if (total < sold + held) return { ...VALIDATION, message: minimumQuotaMessage(sold + held) };

    const [movement] = await tx.insert(quotaMovements)
      .values({ departureId, kind, delta, reason: reason.trim(), origin, ...stamps(actorId) }).returning();
    let quota = locked.departure.quota;
    if (delta !== 0) quota = await recalculateQuota(tx, departureId, actorId);
    else await tx.update(departures).set(versionedBy(actorId, locked.departure.version)).where(eq(departures.id, departureId));
    await recordAudit(tx, { entity: "movement", entityId: movement.id, action: "alta", actor: actorId, before: null, after: movement });
    return { movement, quota, version: locked.departure.version + 1 };
  }

  if (transaction) return write(transaction, actor);
  const result = await getDb().transaction((tx) => write(tx, actor));
  if (!("error" in result) && delta !== 0) invalidatePublicCatalog();
  return result;
}

function parseOperation(input: OperationInput) {
  const { type, initialQuota, lastSeatsThreshold, internalPrice, airLeadDays, ptLeadDays, pt, ptQty } = input;
  if (type !== undefined && !operationType.enumValues.includes(type)) return null;
  if (initialQuota !== undefined && (initialQuota === null || !isCount(initialQuota) || initialQuota > MAX_QUOTA)) return null;
  if (lastSeatsThreshold === null || ![lastSeatsThreshold, airLeadDays, ptLeadDays].every(isCount)) return null;
  if (!optionalText(pt, 80) || !optionalText(ptQty, 80)) return null;
  const price = internalPrice == null ? internalPrice : parseDepartureInput({ priceDouble: internalPrice }, "update")?.priceDouble;
  if (internalPrice != null && price === undefined) return null;
  const changes = {
    type, initialQuota, lastSeatsThreshold, internalPrice: price, airLeadDays, ptLeadDays,
    pt: pt === undefined ? undefined : pt?.trim() || null,
    ptQty: ptQty === undefined ? undefined : ptQty?.trim() || null,
  };
  return Object.values(changes).some((value) => value !== undefined) ? changes : null;
}

export async function updateOperation(input: OperationInput) {
  const actor = await operationActor("operations.write");
  if (!actor) return FORBIDDEN;
  const result = await getDb().transaction((tx) => updateOperationInTransaction(tx, actor, input));
  if ("error" in result) return result;
  const { publishChanged, ...updated } = result;
  if (publishChanged) invalidatePublicCatalog();
  return updated;
}

export async function updateOperationInTransaction(tx: OperationsTx, actor: string, input: OperationInput) {
  const { departureId, version } = input;
  const changes = parseOperation(input);
  if (!validTarget(departureId, version) || !changes) return VALIDATION;

  const locked = await lockOperation(tx, departureId);
  if (!locked || locked.operation.version !== version) return CONFLICT;
  const { operation: before, departure } = locked;
  const changedQuota = changes.initialQuota !== undefined && changes.initialQuota !== before.initialQuota;
  if (changedQuota) {
    const { current, sold, held } = await quotaBalance(tx, departureId, changes.initialQuota!);
    if (current < 0 || current > MAX_QUOTA) return VALIDATION;
    if (current < sold + held) return { ...VALIDATION, message: minimumQuotaMessage(sold + held) };
  }
  const [operation] = await tx.update(departureOperations).set({ ...changes, ...versionedBy(actor, version) })
    .where(eq(departureOperations.departureId, departureId)).returning();
  const quota = changedQuota ? await recalculateQuota(tx, departureId, actor) : departure.quota;
  await recordAudit(tx, { entity: "operation", entityId: departureId, action: "cambio", actor, before, after: operation });
  return {
    operation, quota, departureVersion: departure.version + Number(changedQuota),
    publishChanged: changedQuota || before.lastSeatsThreshold !== operation.lastSeatsThreshold,
  };
}

export async function setOperationalState(input: StateInput) {
  const actor = await operationActor("operations.state");
  if (!actor) return FORBIDDEN;
  const result = await getDb().transaction((tx) => setOperationalStateInTransaction(tx, actor, input));
  if ("error" in result) return result;
  const { publishChanged, ...updated } = result;
  if (publishChanged) invalidatePublicCatalog();
  return updated;
}

export async function setOperationalStateInTransaction(tx: OperationsTx, actor: string, { departureId, version, opState, reason }: StateInput) {
  const inactive = opState === "cerrada" || opState === "anulada";
  if (!validTarget(departureId, version) || !operationState.enumValues.includes(opState) ||
      !optionalText(reason, 200) || (inactive && !requiredText(reason, 200))) return VALIDATION;
  const stateReason = reason?.trim() || null;

  const locked = await lockOperation(tx, departureId);
  if (!locked || locked.operation.version !== version) return CONFLICT;
  const { departure, operation: before } = locked;
  let state: Departure["state"] = inactive ? "retirado" : departure.state;
  if (!inactive && (before.opState === "cerrada" || before.opState === "anulada")) {
    const [setting] = await tx.select({ timezone: settings.timezone }).from(settings).where(eq(settings.id, 1));
    if (todayIn(setting?.timezone ?? "America/Lima") <= retirementDate(departure)) state = "publicado";
  }
  if (departure.state !== state) {
    await tx.update(departures).set({ state, ...versionedBy(actor, departure.version) }).where(eq(departures.id, departureId));
    await tx.insert(stateChanges).values({
      entity: "departure", entityId: departureId, fromState: departure.state, toState: state,
      reason: stateReason, actor, source: "operaciones", ...stamps(actor),
    });
  }
  const [operation] = await tx.update(departureOperations).set({ opState, stateReason, ...versionedBy(actor, version) })
    .where(eq(departureOperations.departureId, departureId)).returning();
  await recordAudit(tx, {
    entity: "operation", entityId: departureId, action: opState === "anulada" ? "anulacion" : inactive ? "cierre" : "cambio",
    actor, before, after: operation,
  });
  return { operation, state, departureVersion: departure.version + Number(departure.state !== state), publishChanged: departure.state !== state };
}
