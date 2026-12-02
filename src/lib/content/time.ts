/**
 * The only place in src/lib/content that reads the clock (spec 002, R16).
 * Calendar dates are ISO strings "YYYY-MM-DD", like Postgres `date` columns.
 */

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/** Today's calendar date in `timezone` (IANA name, e.g. "America/Lima"). */
export function todayIn(timezone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Hours elapsed from `since` to `now` (negative if `since` is in the future). */
export function hoursSince(since: Date, now: Date = new Date()): number {
  return (now.getTime() - since.getTime()) / MS_PER_HOUR;
}

/** Adds `days` (may be negative) to an ISO calendar date, independent of the process TZ. */
export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day) + days * MS_PER_DAY).toISOString().slice(0, 10);
}
