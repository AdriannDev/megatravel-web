import { eq } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "../../db/client";
import { alertReads } from "../../db/schema";
import { operationActor } from "./audit";
import { operationRowsWithAlerts, upcomingOperationAlerts } from "./rows";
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

type Notice = Pick<AlertItem, "key" | "departureId" | "programName" | "dueOn" | "level">;
const byDueDate = (a: Notice, b: Notice) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999") || a.key.localeCompare(b.key);
const pendingLevels = new Set<AlertLevel>(["black", "red", "amber", "gray"]);
const alertActor = cache(() => operationActor("operations.alerts.read"));
const readAlertKeys = cache(async (userId: string) => {
  const rows = await getDb().select({ key: alertReads.alertKey }).from(alertReads).where(eq(alertReads.userId, userId));
  return new Set(rows.map(({ key }) => key));
});

export async function listAlerts(userId: string, opts?: { level?: AlertLevel }): Promise<AlertItem[]> {
  const actor = await alertActor();
  if (!actor || actor !== userId) return [];

  const [rows, read] = await Promise.all([operationRowsWithAlerts(), readAlertKeys(userId)]);
  return rows.flatMap(({ row, alerts, today }) => alerts
    .filter(({ level }) => !opts?.level || opts.level === level)
    .map(({ key, departureId, deadline, level }) => ({
      key, departureId, mtpe: row.mtpe, programName: row.programName, date: row.date, level,
      label: deadline?.label ?? "Sin fecha límite", dueOn: deadline?.dueOn ?? null,
      daysLeft: deadline ? (Date.parse(deadline.dueOn) - Date.parse(today)) / 86_400_000 : null,
      sold: row.sold, guaranteed: row.guaranteed, available: row.available, programType: row.type,
      read: read.has(key),
    }))).sort(byDueDate);
}

export async function unreadAlerts(userId: string): Promise<{ count: number; urgentCount: number; latest: Notice[] }> {
  const actor = await alertActor();
  if (!actor || actor !== userId) return { count: 0, urgentCount: 0, latest: [] };

  const [rows, read] = await Promise.all([upcomingOperationAlerts(), readAlertKeys(userId)]);
  const unread = rows.flatMap(({ programName, alerts }) => alerts.flatMap(({ key, departureId, deadline, level }) =>
    deadline && pendingLevels.has(level) && !read.has(key)
      ? [{ key, departureId, programName, dueOn: deadline.dueOn, level }]
      : []));
  const urgentCount = unread.filter(({ level }) => level === "black" || level === "red").length;
  return { count: unread.length, urgentCount, latest: unread.sort(byDueDate).slice(0, 5) };
}
