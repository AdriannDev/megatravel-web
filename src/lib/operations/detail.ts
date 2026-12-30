import { asc, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { operationDeadlines as deadlinesTable, quotaMovements } from "../../db/schema";
import { redactDbErrors } from "../auth/session";
import { isId } from "../content/programs";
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
  attachmentsUnavailable: boolean;
  bookings?: Extract<Awaited<ReturnType<typeof listBookings>>, { bookings: unknown }>["bookings"];
};

async function readDeadlines(departureId: string, today: string) {
  const stored = await redactDbErrors("operationDeadlines", () => getDb().select().from(deadlinesTable)
    .where(eq(deadlinesTable.departureId, departureId)).orderBy(asc(deadlinesTable.dueOn), asc(deadlinesTable.id)));
  const extra: DeadlineView[] = stored.filter(({ label }) => label !== AIR_DEADLINE_LABEL).map((deadline) => ({
    id: deadline.id, label: deadline.label, dueOn: deadline.dueOn, level: alertLevel(deadline, today),
    resolution: deadline.resolution, closedAt: deadline.closedAt?.toISOString() ?? null, version: deadline.version,
  }));
  return { stored, extra };
}

export async function operationDeadlines(departureId: string): Promise<DeadlineView[]> {
  if (!await operationActor("operations.view") || !isId(departureId)) return [];
  const { extra } = await readDeadlines(departureId, todayIn("America/Lima"));
  return extra;
}

export async function departureDetail(departureId: string): Promise<DepartureDetail | null> {
  const row = await operationRowByDeparture(departureId);
  if (!row) return null;

  const db = getDb();
  const today = todayIn("America/Lima");
  const privateDetail = await operationActor("bookings.view");
  const [movements, { stored, extra }, notes, attachments, bookings] = await Promise.all([
    db.select({
      date: quotaMovements.createdAt, kind: quotaMovements.kind, delta: quotaMovements.delta, reason: quotaMovements.reason,
      origin: quotaMovements.origin, author: quotaMovements.createdBy,
    }).from(quotaMovements).where(eq(quotaMovements.departureId, departureId))
      .orderBy(asc(quotaMovements.createdAt), asc(quotaMovements.id)),
    readDeadlines(departureId, today),
    privateDetail ? listNotes(departureId) : undefined,
    privateDetail ? redactDbErrors("listAttachments", () => listAttachments(departureId)).catch((error: Error) => {
      console.error(error.message);
      return null;
    }) : undefined,
    privateDetail ? listBookings(departureId) : undefined,
  ]);
  const airClosure = stored.find(({ label, dueOn }) => label === AIR_DEADLINE_LABEL && dueOn === row.airDeadline);
  const deadlines: DeadlineView[] = [];
  if (row.airDeadline) deadlines.push({
    id: null, label: AIR_DEADLINE_LABEL, dueOn: row.airDeadline, level: alertLevel({ dueOn: row.airDeadline, closedAt: airClosure?.closedAt }, today),
    resolution: airClosure?.resolution ?? null, closedAt: airClosure?.closedAt?.toISOString() ?? null, version: null,
  });
  if (row.ptDeadline) deadlines.push({
    id: null, label: "T/L PT", dueOn: row.ptDeadline, level: null, resolution: null, closedAt: null, version: null,
  });
  return {
    row, movements: movements.map((movement) => ({ ...movement, date: movement.date.toISOString() })), deadlines: [...deadlines, ...extra],
    notes: notes && "notes" in notes ? notes.notes : [],
    attachments: attachments && "attachments" in attachments ? attachments.attachments : [],
    attachmentsUnavailable: attachments === null,
    ...(bookings && "bookings" in bookings ? { bookings: bookings.bookings } : {}),
  };
}
