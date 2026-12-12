/**
 * Pure content rules (spec 002 §2: R3, R4, R11, R12, R14, R16, R17).
 * No database access: callers pass plain values plus the agency clock.
 * Input types are local on purpose; src/db is built in parallel (T1).
 */
import { addDays, hoursSince, todayIn } from "./time";

export const MAX_RETIREMENT_LEAD_DAYS = 365;

export type ContentState = "borrador" | "publicado" | "retirado";

/** Agency time zone (`settings.timezone`) and the current instant. */
export type Clock = { timezone: string; now: Date };

export type DepartureRuleInput = {
  /** ISO calendar date "YYYY-MM-DD" (Postgres `date`). */
  date: string;
  state: ContentState;
  /** null = not reported (still available); 0 = no seats. */
  quota: number | null;
  retirementLeadDays: number;
};

/** Last day on which the departure can remain available (015 R2). */
export function retirementDate(departure: { date: string; retirementLeadDays: number }): string {
  return addDays(departure.date, -departure.retirementLeadDays);
}

/** R3: published, quota null or > 0, and today (agency TZ) through the cutoff. */
export function isDepartureAvailable(
  departure: DepartureRuleInput,
  clock: Clock,
): boolean {
  if (departure.state !== "publicado") return false;
  if (departure.quota !== null && departure.quota <= 0) return false;
  const today = todayIn(clock.timezone, clock.now);
  return today <= retirementDate(departure);
}

/** R17: departure date + (program days − 1). Never stored. */
export function returnDate(departureDate: string, programDays: number): string {
  return addDays(departureDate, programDays - 1);
}

/** R4: lowest double-room price among available departures, or null if none. */
export function fromPrice(
  departures: ReadonlyArray<DepartureRuleInput & { priceDouble: number | string }>,
  clock: Clock,
): number | null {
  let lowest: number | null = null;
  for (const departure of departures) {
    if (!isDepartureAvailable(departure, clock)) continue;
    const price = Number(departure.priceDouble);
    if (lowest === null || price < lowest) lowest = price;
  }
  return lowest;
}

/**
 * R12: "Últimas plazas" when set by hand, or when quota is > 0 and not above
 * the departure's threshold. Quota 0 never gets a label (no sold-out label or state exists).
 */
export function showsLastSeats(departure: {
  quota: number | null;
  lastSeats: boolean;
  lastSeatsThreshold: number | null;
}): boolean {
  const { quota, lastSeats, lastSeatsThreshold } = departure;
  if (quota !== null && quota <= 0) return false;
  if (lastSeats) return true;
  return lastSeatsThreshold !== null && quota !== null && quota <= lastSeatsThreshold;
}

export type QuotaReviewStatus = "vigente" | "por_revisar" | "no_aplica";

/**
 * R11: a published departure is "por_revisar" when more than `validityHours`
 * (`settings.quota_validity_hours`, 48 by default) have passed since the last
 * review, or it was never reviewed. Exactly `validityHours` is still "vigente".
 */
export function quotaReviewStatus(
  departure: { state: ContentState; quotaReviewedAt: Date | null },
  validityHours: number,
  now: Date,
): QuotaReviewStatus {
  if (departure.state !== "publicado") return "no_aplica";
  if (departure.quotaReviewedAt === null) return "por_revisar";
  return hoursSince(departure.quotaReviewedAt, now) > validityHours ? "por_revisar" : "vigente";
}

/** R14: shown only while today (agency TZ) is within [startsOn, endsOn], both inclusive. */
export function isPromotionActive(
  promotion: { startsOn: string | null; endsOn: string | null },
  clock: Clock,
): boolean {
  const today = todayIn(clock.timezone, clock.now);
  return (promotion.startsOn === null || promotion.startsOn <= today)
    && (promotion.endsOn === null || today <= promotion.endsOn);
}
