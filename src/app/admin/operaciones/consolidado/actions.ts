"use server";

import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ForbiddenError, requireRole } from "../../../../lib/auth/dal";
import { redactDbErrors, type Role } from "../../../../lib/auth/session";
import { PERMISSIONS } from "../../../../lib/content/permissions";
import { VALIDATION, isId, type ContentError } from "../../../../lib/content/programs";
import { todayIn } from "../../../../lib/content/time";
import { getDb } from "../../../../db/client";
import { operationDeadlines } from "../../../../db/schema";
import { saveOperation, type SaveOperationInput } from "../../../../lib/operations/composite";
import type { DeadlineView } from "../../../../lib/operations/detail";
import { AIR_DEADLINE_LABEL, alertLevel } from "../../../../lib/operations/rules";

// Spec 019 B5/B6. Errors are codes, never UI text; DB errors keep only operation + SQLSTATE (A-01).
const FORBIDDEN: ContentError = { error: "forbidden" };

/** True when the session's role may run the action. Literal requireRole: guard.test.ts looks for it in action files. */
async function mayRun(roles: readonly Role[]) {
  try {
    await requireRole(...roles);
    return true;
  } catch (error) {
    if (error instanceof ForbiddenError) return false;
    throw error;
  }
}

/**
 * D9: saves the operation data of a departure (fare, type, quota, threshold, PT, T/L days, state with reason, extra deadlines)
 * in one transaction checked against `operationVersion`. `saveOperation` also requires `operations.state` to change the state.
 * On success every Operations view, the bell and the menu counter refresh (R6).
 */
export async function saveOperationAction(input: SaveOperationInput) {
  if (!await mayRun(PERMISSIONS["operations.write"])) return FORBIDDEN;
  const result = await redactDbErrors("saveOperation", () => saveOperation(input));
  if (!("error" in result)) revalidatePath("/admin/operaciones", "layout");
  return result;
}

/**
 * The stored extra deadlines `OperationEditor` edits, read when the Consolidado opens it (rows carry no deadlines).
 * Not `departureDetail`: that one also signs attachment URLs and reads bookings, which the editor never shows.
 */
export async function operationDeadlinesAction(departureId: string): Promise<{ deadlines: DeadlineView[] } | ContentError> {
  if (!await mayRun(PERMISSIONS["operations.write"])) return FORBIDDEN;
  if (!isId(departureId)) return VALIDATION;
  const today = todayIn("America/Lima");
  const rows = await redactDbErrors("operationDeadlines", () => getDb().select().from(operationDeadlines)
    .where(eq(operationDeadlines.departureId, departureId)).orderBy(asc(operationDeadlines.dueOn), asc(operationDeadlines.id)));
  return {
    deadlines: rows.filter(({ label }) => label !== AIR_DEADLINE_LABEL).map((deadline) => ({
      id: deadline.id, label: deadline.label, dueOn: deadline.dueOn, level: alertLevel(deadline, today),
      resolution: deadline.resolution, closedAt: deadline.closedAt?.toISOString() ?? null, version: deadline.version,
    })),
  };
}
