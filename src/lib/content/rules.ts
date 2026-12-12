/**
 * Pure content rules (spec 002 §2: R3, R4, R14, R16, R17).
 * No database access: callers pass plain values plus the agency clock.
 * Input types are local on purpose; src/db is built in parallel (T1).
 */
import { addDays, todayIn } from "./time";

export const MAX_RETIREMENT_LEAD_DAYS = 365;

export type ContentState = "borrador" | "publicado" | "retirado";

/** Agency time zone (`settings.timezone`) and the current instant. */
export type Clock = { timezone: string; now: Date };

export type DepartureRuleInput = {
  /** ISO calendar date "YYYY-MM-DD" (Postgres `date`). */
  date: string;
  state: ContentState;
  quota: number;
  retirementLeadDays: number;
};

/** Last day on which the departure can remain available (015 R2). */
export function retirementDate(departure: { date: string; retirementLeadDays: number }): string {
  return addDays(departure.date, -departure.retirementLeadDays);
}

/** R3: published, quota > 0, and today (agency TZ) through the cutoff. */
export function isDepartureAvailable(
  departure: DepartureRuleInput,
  clock: Clock,
): boolean {
  if (departure.state !== "publicado") return false;
  if (departure.quota <= 0) return false;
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

/** R14: shown only while today (agency TZ) is within [startsOn, endsOn], both inclusive. */
export function isPromotionActive(
  promotion: { startsOn: string | null; endsOn: string | null },
  clock: Clock,
): boolean {
  const today = todayIn(clock.timezone, clock.now);
  return (promotion.startsOn === null || promotion.startsOn <= today)
    && (promotion.endsOn === null || today <= promotion.endsOn);
}
