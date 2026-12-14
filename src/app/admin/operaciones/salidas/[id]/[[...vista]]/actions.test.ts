import { revalidatePath } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { validateSessionToken } from "../../../../../../lib/auth/session";
import { cancelBooking, cancelPassenger } from "../../../../../../lib/operations/bookings";
import { saveBooking, type SaveBookingInput } from "../../../../../../lib/operations/composite";
import { cancelBookingAction, cancelPassengerAction, saveBookingAction } from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock(import("../../../../../../lib/auth/session"), async (original) => ({ ...(await original()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/composite"), () => ({ saveBooking: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/bookings"), () => ({ cancelBooking: vi.fn(), cancelPassenger: vi.fn() }));

const DEPARTURE = "00000000-0000-4000-8000-000000000001";
const BOOKING = "00000000-0000-4000-8000-000000000002";
const PASSENGER = "00000000-0000-4000-8000-000000000003";
const created: SaveBookingInput = { departureId: DEPARTURE, departureVersion: 4, agency: "Viajes Sol", passengers: [{ name: "Ana Pérez" }] };
const edited: SaveBookingInput = {
  departureId: DEPARTURE, bookingId: BOOKING, bookingVersion: 2, agency: "Viajes Sol",
  passengers: [{ passengerId: PASSENGER, version: 3, name: "Ana Pérez Díaz" }, { name: "Luis Pérez" }],
};
const as = (role: "producto" | "administrador" | "marketing" | "reservas" | "ventas") =>
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveBooking).mockResolvedValue({ ok: true });
  vi.mocked(cancelBooking).mockResolvedValue({ booking: { id: BOOKING } as never, departureVersion: 5 });
  vi.mocked(cancelPassenger).mockResolvedValue({ passenger: { id: PASSENGER, passport: "X1" } as never, departureVersion: 5 });
});

test.each(["reservas", "administrador"] as const)("%s saves a new or edited booking with its passengers all or nothing", async (role) => {
  as(role);
  for (const input of [created, edited]) expect(await saveBookingAction(input)).toEqual({ ok: true });
  expect(saveBooking).toHaveBeenNthCalledWith(1, created);
  expect(saveBooking).toHaveBeenNthCalledWith(2, edited);
  expect(revalidatePath).toHaveBeenCalledTimes(2);
  expect(revalidatePath).toHaveBeenCalledWith("/admin/operaciones", "layout");
});

test.each(["marketing", "producto", "ventas"] as const)("R2 %s cannot save, cancel a booking or cancel a passenger", async (role) => {
  as(role);
  expect(await saveBookingAction(created)).toEqual({ error: "forbidden" });
  expect(await cancelBookingAction({ bookingId: BOOKING, version: 2, reason: "Cliente desiste" })).toEqual({ error: "forbidden" });
  expect(await cancelPassengerAction({ passengerId: PASSENGER, version: 3, reason: "Cliente desiste" })).toEqual({ error: "forbidden" });
  expect(saveBooking).not.toHaveBeenCalled();
  expect(cancelBooking).not.toHaveBeenCalled();
  expect(cancelPassenger).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("R4 a stale booking version comes back as a conflict and nothing is revalidated", async () => {
  as("reservas");
  vi.mocked(saveBooking).mockResolvedValue({ error: "conflict" });
  expect(await saveBookingAction(edited)).toEqual({ error: "conflict" });
  vi.mocked(cancelBooking).mockResolvedValue({ error: "conflict" });
  expect(await cancelBookingAction({ bookingId: BOOKING, version: 1, reason: "Cliente desiste" })).toEqual({ error: "conflict" });
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("R5 cancelling requires a reason: blank reasons never reach the 016 functions", async () => {
  as("reservas");
  expect(await cancelBookingAction({ bookingId: BOOKING, version: 2, reason: "  " })).toEqual({ error: "validation" });
  expect(await cancelPassengerAction({ passengerId: PASSENGER, version: 3, reason: "" })).toEqual({ error: "validation" });
  expect(cancelBooking).not.toHaveBeenCalled();
  expect(cancelPassenger).not.toHaveBeenCalled();
});

test("a missing input is a validation error, never a database call", async () => {
  as("reservas");
  const call = (action: (input: never) => Promise<unknown>) => action(undefined as never);
  for (const action of [saveBookingAction, cancelBookingAction, cancelPassengerAction]) expect(await call(action)).toEqual({ error: "validation" });
  expect(saveBooking).not.toHaveBeenCalled();
});

test("R5 cancels a booking or a passenger with its version and reason, and returns no passenger data", async () => {
  as("reservas");
  expect(await cancelBookingAction({ bookingId: BOOKING, version: 2, reason: "Cliente desiste" })).toEqual({ ok: true });
  expect(cancelBooking).toHaveBeenCalledExactlyOnceWith({ bookingId: BOOKING, version: 2, reason: "Cliente desiste" });
  expect(await cancelPassengerAction({ passengerId: PASSENGER, version: 3, reason: "Viaje cancelado" })).toEqual({ ok: true });
  expect(cancelPassenger).toHaveBeenCalledExactlyOnceWith({ passengerId: PASSENGER, version: 3, reason: "Viaje cancelado" });
  expect(revalidatePath).toHaveBeenCalledTimes(2);
});

test("database errors keep only the operation name", async () => {
  as("administrador");
  vi.mocked(saveBooking).mockRejectedValue(Object.assign(new Error("secret detail"), { cause: { code: "23505" } }));
  await expect(saveBookingAction(created)).rejects.toThrow(/^saveBooking: database error 23505$/);
});
