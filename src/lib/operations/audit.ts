import { eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departureOperations, departures, operationAudit } from "../../db/schema";
import { ForbiddenError } from "../auth/dal";
import { assertCan, type Action } from "../content/permissions";
import { isDate, isId, isVersion, type ContentError } from "../content/programs";

export type OperationsTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
type AuditEntry = Pick<typeof operationAudit.$inferInsert, "entity" | "entityId" | "action" | "actor" | "before" | "after">;

export const CONFLICT: ContentError = { error: "conflict" };
export const FORBIDDEN: ContentError = { error: "forbidden" };

export async function operationActor(action: Action): Promise<string | null> {
  try {
    return (await assertCan(action)).userId;
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

export function versionedBy(actor: string, version: number) {
  return { updatedBy: actor, updatedAt: sql`now()`, version: version + 1 };
}

export async function recordAudit(tx: OperationsTx, entry: AuditEntry): Promise<void> {
  await tx.insert(operationAudit).values({ ...entry, createdBy: entry.actor, updatedBy: entry.actor });
}

export async function lockOperation(tx: OperationsTx, departureId: string) {
  // Lock the departure first and read child rows with a fresh snapshot after waiting for the lock.
  const [departure] = await tx.select().from(departures).where(eq(departures.id, departureId)).for("update");
  if (!departure) return null;
  const [operation] = await tx.select().from(departureOperations).where(eq(departureOperations.departureId, departureId));
  return operation ? { departure, operation } : null;
}

export const validTarget = (id: unknown, version: unknown) => isId(id) && isVersion(version);

export const requiredText = (value: unknown, max = Infinity): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.trim().length <= max && !value.includes("\0");

export const optionalText = (value: unknown, max = Infinity) =>
  value === undefined || value === null ||
  (typeof value === "string" && value.trim().length <= max && !value.includes("\0"));

export const optionalDate = (value: unknown) => value === undefined || value === null || isDate(value);
