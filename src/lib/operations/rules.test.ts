import { expect, test } from "vitest";
import { todayIn } from "../content/time";
import { airDeadline, alertLevel, alertsFor, availableSeats, currentQuota, derivedStatus, isOperational, ptDeadline, showsLastSeats, soldSeats } from "./rules";

const today = todayIn("America/Lima", new Date("2026-12-08T03:00:00Z"));
const row = {
  id: "departure", date: "2027-03-01", opState: "abierta", type: "bloqueo",
  initialQuota: 10, movements: [{ delta: 2 }, { delta: -3 }, { delta: 0 }],
  bookings: [{ status: "activa", passengers: [{ status: "activo" }, { status: "anulado" }] },
    { status: "anulada", passengers: [{ status: "activo" }] }],
  airLeadDays: 1, ptLeadDays: 0, deadlines: [], lastSeats: false,
} as const;

test("counts guaranteed, sold and available seats from movements and active passengers", () => {
  expect(today).toBe("2026-12-07");
  expect([currentQuota(row), soldSeats(row), availableSeats(row)]).toEqual([9, 1, 8]);
  expect(availableSeats({ ...row, initialQuota: 0 })).toBe(0);
});

test("subtracts only active holds from available seats", () => {
  expect(availableSeats({ ...row, bookings: [
    ...row.bookings,
    { kind: "separacion", heldSeats: 3, status: "activa", passengers: [] },
    { kind: "separacion", heldSeats: 4, status: "anulada", passengers: [] },
  ] })).toBe(5);
});

test.each([
  ["cerrada", 0, "cerrada"], ["anulada", 2, "anulada"], ["abierta", 1, "sin_cupo"],
  ["reduccion", 2, "vendido"], ["reduccion", 3, "reduccion"], ["abierta", 3, "abierta"],
] as const)("derives %s at %i initial seats as %s", (opState, initialQuota, status) => {
  expect(derivedStatus({ ...row, opState, initialQuota })).toBe(status);
});

test("uses the Lima calendar date inclusively and excludes inactive departures", () => {
  expect(isOperational({ ...row, date: today }, today)).toBe(true);
  expect(isOperational({ ...row, date: "2026-12-06" }, today)).toBe(false);
  expect(isOperational({ ...row, opState: "cerrada" }, today)).toBe(false);
  expect(isOperational({ ...row, opState: "anulada" }, today)).toBe(false);
});

test("calculates calendar deadlines and picks the closure for the current air date", () => {
  const deadlines = [
    { id: "old", label: "T/L aéreo", dueOn: "2027-02-27", closedAt: "2026-12-07", resolution: "Antes" },
    { id: "new", label: "T/L aéreo", dueOn: "2027-02-28", closedAt: "2026-12-07", resolution: "Ahora" },
  ];
  expect(airDeadline({ ...row, deadlines })).toMatchObject({ dueOn: "2027-02-28", closedAt: "2026-12-07", resolution: "Ahora" });
  expect(airDeadline({ ...row, airLeadDays: null })).toBeUndefined();
  expect(airDeadline({ ...row, date: "2028-03-01" })?.dueOn).toBe("2028-02-29");
  expect(airDeadline({ ...row, date: "0001-01-02", airLeadDays: 2 })).toBeUndefined();
  expect(ptDeadline(row)).toBe("2027-03-01");
});

test.each([
  ["2026-12-06", "black"], ["2026-12-07", "red"], ["2026-12-27", "red"],
  ["2026-12-28", "amber"], ["2027-02-05", "amber"], ["2027-02-06", "gray"],
  ["2027-04-06", "gray"], ["2027-04-07", "outside"],
])("alerts on %s at level %s", (dueOn, level) => {
  expect(alertLevel({ dueOn }, today)).toBe(level);
  expect(alertLevel({ dueOn, closedAt: today }, today)).toBe("done");
});

test("alerts have a new key at a new urgency, include missing air and respect eligibility", () => {
  const deadlines = [{ id: "payment", label: "Pago", dueOn: "2026-12-28" }];
  const input = { ...row, airLeadDays: null, deadlines };
  const [amber, missing] = alertsFor(input, today);
  const [red] = alertsFor(input, "2026-12-08");
  expect([amber.level, red.level, missing.level]).toEqual(["amber", "red", "missing"]);
  expect(red.key).not.toBe(amber.key);
  expect(alertsFor({ ...input, type: "tarifa_publicada" }, today)).toEqual([]);
  expect(alertsFor({ ...input, opState: "anulada" }, today)).toEqual([]);
  expect(alertsFor({ ...input, initialQuota: 2 }, today)).toEqual([]);
});

test("last-seats flag or positive availability at or below the threshold", () => {
  expect(showsLastSeats({ ...row, initialQuota: 5 })).toBe(true);
  expect(showsLastSeats({ ...row, initialQuota: 6 })).toBe(false);
  expect(showsLastSeats({ ...row, initialQuota: 2 })).toBe(false);
  expect(showsLastSeats({ ...row, initialQuota: 2, lastSeats: true })).toBe(true);
  expect(showsLastSeats({ ...row, lastSeatsThreshold: 8 })).toBe(true);
});
