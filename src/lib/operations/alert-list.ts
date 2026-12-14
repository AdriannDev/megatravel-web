import { eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { alertReads } from "../../db/schema";
import { operationActor } from "./audit";
import { operationRowsWithAlerts } from "./rows";
import type { AlertLevel } from "./rules";

export type AlertItem = {
  key: string;
  departureId: string;
  mtpe: string;
  programName: string;
  date: string;
  label: string;
  dueOn: string | null;
  level: AlertLevel;
  daysLeft: number | null;
  sold: number;
  guaranteed: number;
  available: number;
  programType: string;
  read: boolean;
};

export async function listAlerts(userId: string, opts?: { level?: AlertLevel }): Promise<AlertItem[]> {
  const actor = await operationActor("operations.alerts.read");
  if (!actor || actor !== userId) return [];

  const [rows, readRows] = await Promise.all([
    operationRowsWithAlerts(),
    getDb().select({ key: alertReads.alertKey }).from(alertReads).where(eq(alertReads.userId, userId)),
  ]);
  const read = new Set(readRows.map(({ key }) => key));
  return rows.flatMap(({ row, alerts, today }) => alerts
    .filter(({ level }) => !opts?.level || opts.level === level)
    .map(({ key, departureId, deadline, level }) => ({
      key, departureId, mtpe: row.mtpe, programName: row.programName, date: row.date, level,
      label: deadline?.label ?? "Sin fecha límite", dueOn: deadline?.dueOn ?? null,
      daysLeft: deadline ? (Date.parse(deadline.dueOn) - Date.parse(today)) / 86_400_000 : null,
      sold: row.sold, guaranteed: row.guaranteed, available: row.available, programType: row.type,
      read: read.has(key),
    }))).sort((a, b) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999") || a.key.localeCompare(b.key));
}

export async function unreadAlerts(userId: string): Promise<{ count: number; urgentCount: number; latest: AlertItem[] }> {
  const unread = (await listAlerts(userId)).filter(({ dueOn, level, read }) =>
    !read && dueOn !== null && ["black", "red", "amber", "gray"].includes(level));
  const urgentCount = unread.filter(({ level }) => level === "black" || level === "red").length;
  return { count: unread.length, urgentCount, latest: unread.slice(0, 5) };
}
