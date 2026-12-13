import { asc, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { operationDeadlines, quotaMovements } from "../../db/schema";
import { todayIn } from "../content/time";
import { listAttachments } from "./attachments";
import { operationActor } from "./audit";
import { listBookings } from "./bookings";
import { listNotes } from "./notes";
import { operationRowByDeparture, type OperationRow } from "./rows";
import { AIR_DEADLINE_LABEL, alertLevel, type AlertLevel } from "./rules";

export type DeadlineView = {
  id: string | null;
  label: string;
  dueOn: string | null;
  level: AlertLevel | null;
  resolution: string | null;
  closedAt: string | null;
  version: number | null;
};

export type DepartureDetail = {
  row: OperationRow;
  movements: {
    date: string;
    kind: (typeof quotaMovements.$inferSelect)["kind"];
    delta: number;
    reason: string;
    origin: (typeof quotaMovements.$inferSelect)["origin"];
    author: string | null;
  }[];
  deadlines: DeadlineView[];
  notes: Extract<Awaited<ReturnType<typeof listNotes>>, { notes: unknown }>["notes"];
  attachments: Extract<Awaited<ReturnType<typeof listAttachments>>, { attachments: unknown }>["attachments"];
  bookings?: Extract<Awaited<ReturnType<typeof listBookings>>, { bookings: unknown }>["bookings"];
};

export async function departureDetail(departureId: string): Promise<DepartureDetail | null> {
  const row = await operationRowByDeparture(departureId);
  if (!row) return null;

  const db = getDb();
  const today = todayIn("America/Lima");
  const privateDetail = await operationActor("bookings.view");
  const [movements, storedDeadlines, notes, attachments, bookings] = await Promise.all([
    db.select({
      date: quotaMovements.createdAt, kind: quotaMovements.kind, delta: quotaMovements.delta, reason: quotaMovements.reason,
      origin: quotaMovements.origin, author: quotaMovements.createdBy,
    }).from(quotaMovements).where(eq(quotaMovements.departureId, departureId))
      .orderBy(asc(quotaMovements.createdAt), asc(quotaMovements.id)),
    db.select().from(operationDeadlines).where(eq(operationDeadlines.departureId, departureId))
      .orderBy(asc(operationDeadlines.dueOn), asc(operationDeadlines.id)),
    privateDetail ? listNotes(departureId) : undefined,
    privateDetail ? listAttachments(departureId) : undefined,
    privateDetail ? listBookings(departureId) : undefined,
  ]);
  const airClosure = storedDeadlines.find(({ label, dueOn }) => label === AIR_DEADLINE_LABEL && dueOn === row.airDeadline);
  const deadlines: DeadlineView[] = [];
  if (row.airDeadline) deadlines.push({
    id: null, label: AIR_DEADLINE_LABEL, dueOn: row.airDeadline, level: alertLevel({ dueOn: row.airDeadline, closedAt: airClosure?.closedAt }, today),
    resolution: airClosure?.resolution ?? null, closedAt: airClosure?.closedAt?.toISOString() ?? null, version: null,
  });
  if (row.ptDeadline) deadlines.push({
    id: null, label: "T/L PT", dueOn: row.ptDeadline, level: null, resolution: null, closedAt: null, version: null,
  });
  for (const deadline of storedDeadlines) {
    if (deadline.label === AIR_DEADLINE_LABEL) continue;
    deadlines.push({
      id: deadline.id, label: deadline.label, dueOn: deadline.dueOn, level: alertLevel(deadline, today),
      resolution: deadline.resolution, closedAt: deadline.closedAt?.toISOString() ?? null, version: deadline.version,
    });
  }

  return {
    row, movements: movements.map((movement) => ({ ...movement, date: movement.date.toISOString() })), deadlines,
    notes: notes && "notes" in notes ? notes.notes : [],
    attachments: attachments && "attachments" in attachments ? attachments.attachments : [],
    ...(bookings && "bookings" in bookings ? { bookings: bookings.bookings } : {}),
  };
}
