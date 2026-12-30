/**
 * The only place in src/lib/content that reads the clock (spec 002, R16).
 * Calendar dates are ISO strings "YYYY-MM-DD", like Postgres `date` columns.
 */

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const offsetFormatters = new Map<string, Intl.DateTimeFormat>();

/** Today's calendar date in `timezone` (IANA name, e.g. "America/Lima"). */
export function todayIn(timezone: string, now: Date = new Date()): string {
  let formatter = dateFormatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateFormatters.set(timezone, formatter);
  }
  const parts = formatter.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Offset (ms) of `timezone` from UTC at `instant`, positive east of Greenwich. */
function offsetIn(timezone: string, instant: number): number {
  let formatter = offsetFormatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    offsetFormatters.set(timezone, formatter);
  }
  const parts = formatter.formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  const wall = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
  return wall - Math.floor(instant / 1000) * 1000;
}

/**
 * The last instant of the ISO calendar date `isoDate` in `timezone` (spec 013: `ends_on` countdowns),
 * independent of the process TZ. Like Postgres `(date + 1) AT TIME ZONE tz - 1 ms`: one ms before the
 * first instant of the next local day, so a repeated 23:xx hour (DST end) still belongs to `isoDate`.
 */
export function endOfDayIn(isoDate: string, timezone: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  const nextMidnight = Date.UTC(year, month - 1, day + 1);
  const offsets = [offsetIn(timezone, nextMidnight - MS_PER_DAY), offsetIn(timezone, nextMidnight + MS_PER_DAY)];
  const candidates = offsets.map((offset) => nextMidnight - offset);
  const exact = candidates.filter((instant) => offsetIn(timezone, instant) === nextMidnight - instant);
  if (exact.length > 0) return new Date(Math.min(...exact) - 1);
  // Local midnight falls in a DST gap: the next day starts at the transition, between both candidates.
  let [lo, hi] = [Math.min(...candidates), Math.max(...candidates)];
  const offsetAfter = offsetIn(timezone, hi);
  while (hi - lo > 1000) {
    const mid = lo + Math.floor((hi - lo) / 2000) * 1000;
    if (offsetIn(timezone, mid) === offsetAfter) hi = mid;
    else lo = mid;
  }
  return new Date(hi - 1);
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
