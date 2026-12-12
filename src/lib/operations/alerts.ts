import { inArray } from "drizzle-orm";
import { getDb } from "../../db/client";
import { alertReads, departureOperations } from "../../db/schema";
import { isDate, isId, VALIDATION } from "../content/programs";
import { FORBIDDEN, operationActor, recordAudit } from "./audit";

function validAlertKey(key: unknown): key is string {
  if (typeof key !== "string") return false;
  const [departureId, deadline, ...parts] = key.split(":");
  if (!isId(departureId)) return false;
  if (deadline === "air" && parts.length === 1) return parts[0] === "missing";
  const level = parts.at(-1) ?? "";
  if (!["black", "red", "amber", "gray", "outside", "done"].includes(level)) return false;
  if (deadline === "air") return parts.length === 3 && parts[0] === departureId && isDate(parts[1]);
  return parts.length === 1 && isId(deadline);
}

export async function markAlertsRead(userId: string, keys: readonly string[]) {
  const actor = await operationActor("operations.alerts.read");
  if (!actor || actor !== userId) return FORBIDDEN;
  if (!Array.isArray(keys) || !Array.from(keys).every(validAlertKey)) return VALIDATION;
  const unique = [...new Set(keys)].sort();
  if (unique.length === 0) return { marked: 0 };
  const departureIds = [...new Set(unique.map((key) => key.split(":")[0]))];

  return getDb().transaction(async (tx) => {
    const found = await tx.select({ id: departureOperations.departureId }).from(departureOperations)
      .where(inArray(departureOperations.departureId, departureIds));
    if (found.length !== departureIds.length) return VALIDATION;
    const rows = await tx.insert(alertReads).values(unique.map((alertKey) => ({
      userId, alertKey, createdBy: actor, updatedBy: actor,
    }))).onConflictDoNothing().returning();
    for (const row of rows) {
      await recordAudit(tx, { entity: "operation", entityId: row.alertKey.split(":")[0], action: "cambio", actor, before: null, after: row });
    }
    return { marked: rows.length };
  });
}
