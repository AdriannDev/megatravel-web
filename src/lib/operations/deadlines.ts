import { and, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departureOperations, operationDeadlines } from "../../db/schema";
import { isDate, VALIDATION } from "../content/programs";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, recordAudit, requiredText, validTarget, versionedBy, type OperationsTx } from "./audit";
import { AIR_DEADLINE_LABEL, airDeadline } from "./rules";

type DepartureTarget = { departureId: string; version: number };
type DeadlineTarget = { deadlineId: string; version: number };
type Deadline = typeof operationDeadlines.$inferSelect;
type DeadlineFields = Pick<Deadline, "label" | "dueOn">;

const stamps = (actor: string) => ({ createdBy: actor, updatedBy: actor });
const validLabel = (label: unknown) => requiredText(label, 80) && label.trim() !== AIR_DEADLINE_LABEL;

async function lockDeadline(tx: OperationsTx, deadlineId: string, expectedDepartureId?: string) {
  const [location] = await tx.select({ departureId: operationDeadlines.departureId })
    .from(operationDeadlines).where(eq(operationDeadlines.id, deadlineId));
  if (!location || (expectedDepartureId !== undefined && location.departureId !== expectedDepartureId)) return null;
  if (!await lockOperation(tx, location.departureId)) return null;
  const [deadline] = await tx.select().from(operationDeadlines).where(eq(operationDeadlines.id, deadlineId));
  return deadline;
}

async function changeDeadline(
  tx: OperationsTx,
  { deadlineId, version }: DeadlineTarget,
  actor: string,
  action: "cambio" | "cierre",
  changes: Partial<Pick<Deadline, "label" | "dueOn" | "resolution" | "closedAt" | "closedBy">>,
  expectedDepartureId?: string,
) {
  const before = await lockDeadline(tx, deadlineId, expectedDepartureId);
  if (!before || before.version !== version || before.closedAt || before.label === AIR_DEADLINE_LABEL) return CONFLICT;
  const [deadline] = await tx.update(operationDeadlines).set({ ...changes, ...versionedBy(actor, version) })
    .where(eq(operationDeadlines.id, deadlineId)).returning();
  await recordAudit(tx, { entity: "deadline", entityId: deadlineId, action, actor, before, after: deadline });
  return { deadline };
}

export async function addDeadline(input: DepartureTarget & DeadlineFields) {
  const actor = await operationActor("operations.write");
  if (!actor) return FORBIDDEN;
  return getDb().transaction((tx) => addDeadlineInTransaction(tx, actor, input));
}

export async function addDeadlineInTransaction(tx: OperationsTx, actor: string, { departureId, version, label, dueOn }: DepartureTarget & DeadlineFields) {
  if (!validTarget(departureId, version) || !validLabel(label) || !isDate(dueOn)) return VALIDATION;

  const locked = await lockOperation(tx, departureId);
  if (!locked || locked.operation.version !== version) return CONFLICT;
  const [deadline] = await tx.insert(operationDeadlines).values({ departureId, label: label.trim(), dueOn, ...stamps(actor) }).returning();
  await tx.update(departureOperations).set(versionedBy(actor, version)).where(eq(departureOperations.departureId, departureId));
  await recordAudit(tx, { entity: "deadline", entityId: deadline.id, action: "alta", actor, before: null, after: deadline });
  return { deadline, operationVersion: version + 1 };
}

export async function updateDeadline(input: DeadlineTarget & Partial<DeadlineFields>) {
  const actor = await operationActor("operations.write");
  if (!actor) return FORBIDDEN;
  return getDb().transaction((tx) => updateDeadlineInTransaction(tx, actor, input));
}

export async function updateDeadlineInTransaction(
  tx: OperationsTx, actor: string, { deadlineId, version, label, dueOn }: DeadlineTarget & Partial<DeadlineFields>,
  expectedDepartureId?: string,
) {
  if (!validTarget(deadlineId, version) || (label === undefined && dueOn === undefined) ||
      (label !== undefined && !validLabel(label)) || (dueOn !== undefined && !isDate(dueOn))) return VALIDATION;

  return changeDeadline(tx, { deadlineId, version }, actor, "cambio", { label: label?.trim(), dueOn }, expectedDepartureId);
}

export async function closeDeadline({ deadlineId, version, resolution }: DeadlineTarget & { resolution: string }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  if (!validTarget(deadlineId, version) || !requiredText(resolution, 550)) return VALIDATION;

  return getDb().transaction((tx) => changeDeadline(tx, { deadlineId, version }, actor, "cierre", {
    resolution: resolution.trim(), closedAt: new Date(), closedBy: actor,
  }));
}

export async function closeAirDeadline({ departureId, version, dueOn, resolution }: DepartureTarget & { dueOn: string; resolution: string }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  if (!validTarget(departureId, version) || !isDate(dueOn) || !requiredText(resolution, 550)) return VALIDATION;

  return getDb().transaction(async (tx) => {
    const locked = await lockOperation(tx, departureId);
    if (!locked || locked.operation.version !== version) return CONFLICT;
    const scheduled = airDeadline({ ...locked.departure, airLeadDays: locked.operation.airLeadDays, deadlines: [] });
    if (scheduled?.dueOn !== dueOn) return CONFLICT;
    const [before] = await tx.select().from(operationDeadlines).where(and(eq(operationDeadlines.departureId, departureId),
      eq(operationDeadlines.label, AIR_DEADLINE_LABEL), eq(operationDeadlines.dueOn, dueOn)));
    if (before) return CONFLICT;
    const [deadline] = await tx.insert(operationDeadlines).values({
      departureId, label: AIR_DEADLINE_LABEL, dueOn, resolution: resolution.trim(),
      closedAt: new Date(), closedBy: actor, ...stamps(actor),
    }).returning();
    await tx.update(departureOperations).set(versionedBy(actor, version)).where(eq(departureOperations.departureId, departureId));
    await recordAudit(tx, { entity: "deadline", entityId: deadline.id, action: "cierre", actor, before: scheduled, after: deadline });
    return { deadline, operationVersion: version + 1 };
  });
}
