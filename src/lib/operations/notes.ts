import { desc, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departureOperations, operationNotes } from "../../db/schema";
import { isId, VALIDATION } from "../content/programs";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, recordAudit, requiredText, validTarget, versionedBy } from "./audit";

export async function addNote({ departureId, version, body }: { departureId: string; version: number; body: string }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  if (!validTarget(departureId, version) || !requiredText(body, 1500)) return VALIDATION;

  return getDb().transaction(async (tx) => {
    const locked = await lockOperation(tx, departureId);
    if (!locked || locked.operation.version !== version) return CONFLICT;
    const [note] = await tx.insert(operationNotes).values({ departureId, body: body.trim(), createdBy: actor, updatedBy: actor }).returning();
    await tx.update(departureOperations).set(versionedBy(actor, version)).where(eq(departureOperations.departureId, departureId));
    await recordAudit(tx, { entity: "note", entityId: note.id, action: "alta", actor, before: null, after: note });
    return { note, operationVersion: version + 1 };
  });
}

export async function listNotes(departureId: string) {
  if (!await operationActor("bookings.view")) return FORBIDDEN;
  if (!isId(departureId)) return VALIDATION;
  const notes = await getDb().select().from(operationNotes).where(eq(operationNotes.departureId, departureId))
    .orderBy(desc(operationNotes.createdAt), operationNotes.id);
  return { notes };
}
