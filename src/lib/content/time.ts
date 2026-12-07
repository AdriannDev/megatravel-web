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

/** Offset (ms) of `timezone` from UTC at `instant`, positive east of Greenwich. */
function offsetIn(timezone: string, instant: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  const wall = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
  return wall - Math.floor(instant / 1000) * 1000;
}

/**
 * The instant at 23:59:59.999 of the ISO calendar date `isoDate` in `timezone` (spec 013: `ends_on`
 * countdowns), independent of the process TZ. Re-checks the offset once to land on DST changes.
 */
export function endOfDayIn(isoDate: string, timezone: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  const wall = Date.UTC(year, month - 1, day, 23, 59, 59, 999);
  const guess = wall - offsetIn(timezone, wall);
  return new Date(wall - offsetIn(timezone, guess));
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
