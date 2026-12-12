import { describe, expect, test } from "vitest";
import {
  type Clock,
  fromPrice,
  isDepartureAvailable,
  isPromotionActive,
  quotaReviewStatus,
  retirementDate,
  returnDate,
  showsLastSeats,
} from "./rules";

const LIMA = "America/Lima";
/** Instant late in the Lima day: 22:00 Lima = 03:00 UTC of the next day. */
const at = (limaDate: string): Clock => ({
  timezone: LIMA,
  now: new Date(`${limaDate}T22:00:00-05:00`),
});

const published = { date: "2026-12-20", state: "publicado" as const, quota: 10, retirementLeadDays: 3 };

describe("retirementDate", () => {
  test("is departure date minus the departure lead days", () => {
    expect(retirementDate(published)).toBe("2026-12-17");
    expect(retirementDate({ date: "2027-01-02", retirementLeadDays: 5 })).toBe("2026-12-28");
  });

  test("subtracts the maximum 365 days across a leap day", () => {
    expect(retirementDate({ date: "2024-03-01", retirementLeadDays: 365 })).toBe("2023-03-02");
  });
});

describe("isDepartureAvailable (R3)", () => {
  test("available the day before the cutoff, even late at night (UTC already next day)", () => {
    expect(isDepartureAvailable(published, at("2026-12-16"))).toBe(true);
  });

  test("available on the cutoff day in the agency time zone", () => {
    expect(isDepartureAvailable(published, at("2026-12-17"))).toBe(true);
    expect(
      isDepartureAvailable(published, { timezone: LIMA, now: new Date("2026-12-18T05:00:00Z") }),
    ).toBe(false);
  });

  test("quota 0 is not available; null quota is available", () => {
    const clock = at("2026-12-01");
    expect(isDepartureAvailable({ ...published, quota: 0 }, clock)).toBe(false);
    expect(isDepartureAvailable({ ...published, quota: null }, clock)).toBe(true);
  });

  test("retired or draft departures are not available", () => {
    const clock = at("2026-12-01");
    expect(isDepartureAvailable({ ...published, state: "retirado" }, clock)).toBe(false);
    expect(isDepartureAvailable({ ...published, state: "borrador" }, clock)).toBe(false);
  });

  test("lead 0: available through the departure date", () => {
    const noLead = { ...published, retirementLeadDays: 0 };
    expect(isDepartureAvailable(noLead, at("2026-12-19"))).toBe(true);
    expect(isDepartureAvailable(noLead, at("2026-12-20"))).toBe(true);
  });
});

describe("returnDate (R17)", () => {
  test("14-day program returns 13 days after departure", () => {
    expect(returnDate("2026-12-20", 14)).toBe("2027-01-02");
  });

  test("1-day program returns the same day", () => {
    expect(returnDate("2026-12-20", 1)).toBe("2026-12-20");
  });
});

describe("fromPrice (R4)", () => {
  const clock = at("2026-12-01");

  test("lowest double price among available departures only", () => {
    const departures = [
      { ...published, priceDouble: "1899.00" },
      { ...published, quota: null, priceDouble: "2100.50" },
      { ...published, state: "retirado" as const, priceDouble: "999.00" },
      { ...published, quota: 0, priceDouble: "1000.00" },
      { ...published, date: "2026-12-03", priceDouble: "1200.00" }, // cutoff 11-30: past
      { ...published, date: "2027-02-10", priceDouble: 1750 },
    ];
    expect(fromPrice(departures, clock)).toBe(1750);
  });

  test("null when no departure is available", () => {
    expect(fromPrice([], clock)).toBeNull();
    expect(fromPrice([{ ...published, quota: 0, priceDouble: "1000.00" }], clock)).toBeNull();
  });
});

describe("showsLastSeats (R12)", () => {
  const base = { quota: 20, lastSeats: false, lastSeatsThreshold: null };

  test("manual flag shows the label", () => {
    expect(showsLastSeats({ ...base, lastSeats: true })).toBe(true);
    expect(showsLastSeats({ ...base, quota: null, lastSeats: true })).toBe(true);
    expect(showsLastSeats(base)).toBe(false);
  });

  test("threshold shows the label when 0 < quota <= threshold", () => {
    expect(showsLastSeats({ ...base, lastSeatsThreshold: 5, quota: 5 })).toBe(true);
    expect(showsLastSeats({ ...base, lastSeatsThreshold: 5, quota: 1 })).toBe(true);
    expect(showsLastSeats({ ...base, lastSeatsThreshold: 5, quota: 6 })).toBe(false);
    expect(showsLastSeats({ ...base, lastSeatsThreshold: 5, quota: null })).toBe(false);
  });

  test("quota 0 never shows a label, even if set by hand", () => {
    expect(showsLastSeats({ quota: 0, lastSeats: true, lastSeatsThreshold: 5 })).toBe(false);
  });
});

describe("quotaReviewStatus (R11)", () => {
  const reviewedAt = new Date("2026-12-01T10:00:00Z");
  const departure = { state: "publicado" as const, quotaReviewedAt: reviewedAt };

  test("exactly 48 h is still current; just over 48 h needs review", () => {
    expect(quotaReviewStatus(departure, 48, new Date("2026-12-03T10:00:00Z"))).toBe("vigente");
    expect(quotaReviewStatus(departure, 48, new Date("2026-12-03T10:00:00.001Z"))).toBe("por_revisar");
  });

  test("uses the configured validity", () => {
    expect(quotaReviewStatus(departure, 24, new Date("2026-12-02T11:00:00Z"))).toBe("por_revisar");
  });

  test("never reviewed needs review; non-published does not apply", () => {
    const now = new Date("2026-12-01T11:00:00Z");
    expect(quotaReviewStatus({ ...departure, quotaReviewedAt: null }, 48, now)).toBe("por_revisar");
    expect(quotaReviewStatus({ ...departure, state: "retirado" }, 48, now)).toBe("no_aplica");
    expect(quotaReviewStatus({ ...departure, state: "borrador" }, 48, now)).toBe("no_aplica");
  });
});

describe("isPromotionActive (R14)", () => {
  const promotion = { startsOn: "2026-12-05", endsOn: "2026-12-10" };

  test("active on both range edges (inclusive)", () => {
    expect(isPromotionActive(promotion, at("2026-12-05"))).toBe(true);
    expect(isPromotionActive(promotion, at("2026-12-10"))).toBe(true);
  });

  test("independent optional bounds", () => {
    expect(isPromotionActive({ startsOn: null, endsOn: null }, at("2026-12-04"))).toBe(true);
    expect(isPromotionActive({ ...promotion, startsOn: null }, at("2026-12-04"))).toBe(true);
    expect(isPromotionActive({ ...promotion, startsOn: null }, at("2026-12-11"))).toBe(false);
    expect(isPromotionActive({ ...promotion, endsOn: null }, at("2026-12-11"))).toBe(true);
    expect(isPromotionActive({ ...promotion, endsOn: null }, at("2026-12-04"))).toBe(false);
  });

  test("inactive the day before and the day after, by Lima date", () => {
    expect(isPromotionActive(promotion, at("2026-12-04"))).toBe(false);
    expect(isPromotionActive(promotion, at("2026-12-11"))).toBe(false);
    // 00:30 Lima on Dec 5 is 05:30 UTC: active. 23:30 Lima Dec 10 is Dec 11 UTC: still active.
    expect(isPromotionActive(promotion, { timezone: LIMA, now: new Date("2026-12-05T05:30:00Z") })).toBe(true);
    expect(isPromotionActive(promotion, { timezone: LIMA, now: new Date("2026-12-11T04:30:00Z") })).toBe(true);
  });
});
