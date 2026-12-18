"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getDb } from "../../../../db/client";
import { users } from "../../../../db/schema";
import { ForbiddenError, requireRole } from "../../../../lib/auth/dal";
import { SESSION_COOKIE, redactDbErrors, validateSessionToken, type Role } from "../../../../lib/auth/session";
import { PERMISSIONS, can } from "../../../../lib/content/permissions";
import { VALIDATION, isId, type ContentError } from "../../../../lib/content/programs";
import { saveOperation, type SaveOperationInput } from "../../../../lib/operations/composite";
import { operationDeadlines, type DeadlineView } from "../../../../lib/operations/detail";
import { optionalColumnIds } from "./_consolidado/model";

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
  return { deadlines: await operationDeadlines(departureId) };
}

export async function saveConsolidatedColumnsAction(columns: string[]): Promise<{ ok: true } | { error: "VALIDATION_ERROR" | "FORBIDDEN" }> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (!session || session.mustChangePassword || !can("operations.view", session.role)) return { error: "FORBIDDEN" };
  if (!Array.isArray(columns)) return { error: "VALIDATION_ERROR" };
  const selection = optionalColumnIds(columns);
  if (selection.length !== new Set(columns).size) return { error: "VALIDATION_ERROR" };
  await redactDbErrors("saveConsolidatedColumns", () =>
    getDb().update(users).set({ consolidatedColumns: selection }).where(eq(users.id, session.userId)));
  return { ok: true };
}
