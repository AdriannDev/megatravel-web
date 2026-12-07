import { describe, expect, test } from "vitest";
import { addDays, endOfDayIn, hoursSince, todayIn } from "./time";

const LIMA = "America/Lima"; // UTC−5, no DST (Board decision P2)

describe("todayIn", () => {
  test("returns the agency calendar date, not the UTC one", () => {
    // 03:00 UTC on Dec 1 is still 22:00 on Nov 30 in Lima.
    const now = new Date("2026-12-01T03:00:00Z");
    expect(todayIn(LIMA, now)).toBe("2026-11-30");
    expect(todayIn("UTC", now)).toBe("2026-12-01");
  });

  test("changes day at Lima midnight (05:00 UTC)", () => {
    expect(todayIn(LIMA, new Date("2026-12-01T04:59:59.999Z"))).toBe("2026-11-30");
    expect(todayIn(LIMA, new Date("2026-12-01T05:00:00Z"))).toBe("2026-12-01");
  });

  test("pads month and day", () => {
    expect(todayIn(LIMA, new Date("2027-01-05T12:00:00Z"))).toBe("2027-01-05");
  });
});

describe("hoursSince", () => {
  test("measures elapsed hours, including fractions", () => {
    const since = new Date("2026-12-01T00:00:00Z");
    expect(hoursSince(since, new Date("2026-12-03T00:00:00Z"))).toBe(48);
    expect(hoursSince(since, new Date("2026-12-01T01:30:00Z"))).toBe(1.5);
  });
});

describe("addDays", () => {
  test("crosses month and year boundaries and handles leap years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addDays("2026-12-10", 0)).toBe("2026-12-10");
  });
});

describe("endOfDayIn", () => {
  test("is 23:59:59.999 of the date in the agency time zone, whatever the process TZ", () => {
    expect(endOfDayIn("2026-12-10", LIMA).toISOString()).toBe("2026-12-11T04:59:59.999Z");
    expect(endOfDayIn("2026-12-10", "UTC").toISOString()).toBe("2026-12-10T23:59:59.999Z");
    expect(todayIn(LIMA, endOfDayIn("2026-12-10", LIMA))).toBe("2026-12-10");
    expect(todayIn(LIMA, new Date(endOfDayIn("2026-12-10", LIMA).getTime() + 1))).toBe("2026-12-11");
  });

  test("crosses month and year boundaries and handles leap years", () => {
    expect(endOfDayIn("2026-12-31", LIMA).toISOString()).toBe("2027-01-01T04:59:59.999Z");
    expect(endOfDayIn("2028-02-29", LIMA).toISOString()).toBe("2028-03-01T04:59:59.999Z");
  });

  test("uses the offset in force on that date in zones with DST", () => {
    expect(endOfDayIn("2027-01-15", "Europe/Madrid").toISOString()).toBe("2027-01-15T22:59:59.999Z");
    expect(endOfDayIn("2027-07-15", "Europe/Madrid").toISOString()).toBe("2027-07-15T21:59:59.999Z");
    // DST starts on 2027-03-28 in Madrid; the end of that day is already UTC+2.
    expect(endOfDayIn("2027-03-28", "Europe/Madrid").toISOString()).toBe("2027-03-28T21:59:59.999Z");
  });

  // Expected values from PostgreSQL 18: ((date + 1)::timestamp AT TIME ZONE tz) - interval '1 ms'.
  test.each([
    ["2027-04-03", "America/Santiago", "2027-04-04T03:59:59.999Z"], // DST ends at 24:00: 23:xx happens twice
    ["2027-09-04", "America/Santiago", "2027-09-05T03:59:59.999Z"], // DST starts at 24:00: next midnight skipped
    ["2027-09-05", "America/Santiago", "2027-09-06T02:59:59.999Z"],
    ["2027-10-31", "Europe/Madrid", "2027-10-31T22:59:59.999Z"],
    ["2026-12-10", LIMA, "2026-12-11T04:59:59.999Z"],
    ["2026-12-10", "UTC", "2026-12-10T23:59:59.999Z"],
    ["2011-12-29", "Pacific/Apia", "2011-12-30T09:59:59.999Z"], // Dec 30 was skipped entirely
  ])("%s in %s ends at %s, as in PostgreSQL", (isoDate, timezone, expected) => {
    const end = endOfDayIn(isoDate, timezone);
    expect(end.toISOString()).toBe(expected);
    expect(todayIn(timezone, end)).toBe(isoDate);
    expect(todayIn(timezone, new Date(end.getTime() + 1))).not.toBe(isoDate);
  });

  test("is the last local instant when the next midnight is skipped or repeated", () => {
    // Havana changes at 00:00; PostgreSQL resolves that midnight with the other offset and lands an hour off.
    const cases = [
      ["2027-03-13", "2027-03-14T04:59:59.999Z"], // PostgreSQL: 03:59:59.999Z, still 22:59 local
      ["2027-11-06", "2027-11-07T03:59:59.999Z"], // PostgreSQL: 04:59:59.999Z, already 00:59 on Nov 7
    ];
    for (const [isoDate, expected] of cases) {
      const end = endOfDayIn(isoDate, "America/Havana");
      expect(end.toISOString()).toBe(expected);
      expect(todayIn("America/Havana", end)).toBe(isoDate);
      expect(todayIn("America/Havana", new Date(end.getTime() + 1))).toBe(addDays(isoDate, 1));
    }
  });
});
