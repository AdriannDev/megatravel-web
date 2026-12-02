import { describe, expect, test } from "vitest";
import { addDays, hoursSince, todayIn } from "./time";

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
