import { desc, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { operationNotes } from "../../db/schema";
import { isId, VALIDATION } from "../content/programs";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, recordAudit, requiredText } from "./audit";

export async function addNote({ departureId, body }: { departureId: string; body: string }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  if (!isId(departureId) || !requiredText(body, 1500)) return VALIDATION;

  return getDb().transaction(async (tx) => {
    if (!await lockOperation(tx, departureId)) return CONFLICT;
    const [note] = await tx.insert(operationNotes).values({ departureId, body: body.trim(), createdBy: actor, updatedBy: actor }).returning();
    await recordAudit(tx, { entity: "note", entityId: note.id, action: "alta", actor, before: null, after: note });
    return { note };
  });
}

export async function listNotes(departureId: string) {
  if (!await operationActor("bookings.view")) return FORBIDDEN;
  if (!isId(departureId)) return VALIDATION;
  const notes = await getDb().select().from(operationNotes).where(eq(operationNotes.departureId, departureId))
    .orderBy(desc(operationNotes.createdAt), operationNotes.id);
  return { notes };
}
