import { revalidatePath } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { validateSessionToken } from "../../../../../../lib/auth/session";
import { addMovement } from "../../../../../../lib/operations/quota";
import { addNote } from "../../../../../../lib/operations/notes";
import { closeAirDeadline, closeDeadline } from "../../../../../../lib/operations/deadlines";
import { saveBooking, type SaveBookingInput } from "../../../../../../lib/operations/composite";
import { cancelBooking, cancelPassenger } from "../../../../../../lib/operations/bookings";
import { uploadAttachment } from "../../../../../../lib/operations/attachments";
import {
  addMovementAction, addNoteAction, cancelBookingAction, cancelPassengerAction, closeDeadlineAction, saveBookingAction, uploadAttachmentAction,
} from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock(import("../../../../../../lib/auth/session"), async (original) => ({ ...(await original()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/composite"), () => ({ saveBooking: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/bookings"), () => ({ cancelBooking: vi.fn(), cancelPassenger: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/notes"), () => ({ addNote: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/attachments"), () => ({ uploadAttachment: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/quota"), () => ({ addMovement: vi.fn() }));
vi.mock(import("../../../../../../lib/operations/deadlines"), () => ({ closeDeadline: vi.fn(), closeAirDeadline: vi.fn() }));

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
  vi.mocked(addNote).mockResolvedValue({ note: { id: "note-1", body: "Hola" } as never, operationVersion: 8 });
  vi.mocked(uploadAttachment).mockResolvedValue({ attachment: { id: "img-1", storageKey: "operations/x.jpg" } as never, operationVersion: 8 });
  vi.mocked(addMovement).mockResolvedValue({ movement: { id: "mov-1" } as never, quota: 10, version: 5 });
  vi.mocked(closeDeadline).mockResolvedValue({ deadline: { id: "dl-1" } as never });
  vi.mocked(closeAirDeadline).mockResolvedValue({ deadline: { id: "dl-air" } as never, operationVersion: 8 });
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

const note = { departureId: DEPARTURE, version: 7, body: "Confirmar habitaciones" };
const movement = { departureId: DEPARTURE, version: 4, kind: "devuelto" as const, delta: -2, reason: "Devolución confirmada" };
const extraDeadline = { deadlineId: "00000000-0000-4000-8000-000000000009", version: 2, resolution: "Se solicitó la devolución" };
const airDeadline = { departureId: DEPARTURE, version: 7, dueOn: "2027-01-01", resolution: "Se devolvieron 4 sillas" };
const upload = (file: unknown = new File([new Uint8Array(10)], "rooming.png", { type: "image/png" }), version = "7") => {
  const form = new FormData();
  form.set("departureId", DEPARTURE);
  form.set("version", version);
  if (file) form.set("file", file as File);
  return form;
};

test.each(["reservas", "administrador"] as const)("%s adds a note, uploads an image and closes deadlines (bookings.write)", async (role) => {
  as(role);
  expect(await addNoteAction(note)).toEqual({ ok: true, operationVersion: 8 });
  expect(addNote).toHaveBeenCalledExactlyOnceWith(note);
  expect(await uploadAttachmentAction(upload())).toEqual({ ok: true, operationVersion: 8 });
  expect(uploadAttachment).toHaveBeenCalledExactlyOnceWith({ departureId: DEPARTURE, version: 7, file: expect.any(File) });
  expect(await closeDeadlineAction(extraDeadline)).toEqual({ ok: true });
  expect(closeDeadline).toHaveBeenCalledExactlyOnceWith(extraDeadline);
  expect(await closeDeadlineAction(airDeadline)).toEqual({ ok: true });
  expect(closeAirDeadline).toHaveBeenCalledExactlyOnceWith(airDeadline);
  expect(revalidatePath).toHaveBeenCalledTimes(4);
  expect(revalidatePath).toHaveBeenCalledWith("/admin/operaciones", "layout");
});

test.each(["marketing", "producto", "ventas"] as const)("R2 %s cannot add notes, upload images or close deadlines", async (role) => {
  as(role);
  expect(await addNoteAction(note)).toEqual({ error: "forbidden" });
  expect(await uploadAttachmentAction(upload())).toEqual({ error: "forbidden" });
  expect(await closeDeadlineAction(extraDeadline)).toEqual({ error: "forbidden" });
  expect(await closeDeadlineAction(airDeadline)).toEqual({ error: "forbidden" });
  for (const write of [addNote, uploadAttachment, closeDeadline, closeAirDeadline]) expect(write).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test.each(["producto", "reservas", "administrador"] as const)("%s registers a quota movement against departures.version (operations.movements)", async (role) => {
  as(role);
  expect(await addMovementAction(movement)).toEqual({ ok: true });
  expect(addMovement).toHaveBeenCalledExactlyOnceWith(movement);
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/admin/operaciones", "layout");
});

test.each(["marketing", "ventas"] as const)("R2 %s cannot register a quota movement", async (role) => {
  as(role);
  expect(await addMovementAction(movement)).toEqual({ error: "forbidden" });
  expect(addMovement).not.toHaveBeenCalled();
});

test("R5 a movement or a deadline action without reason never reaches the 016 functions", async () => {
  as("administrador");
  expect(await addMovementAction({ ...movement, reason: "   " })).toEqual({ error: "validation" });
  expect(await closeDeadlineAction({ ...extraDeadline, resolution: "" })).toEqual({ error: "validation" });
  expect(await closeDeadlineAction({ ...airDeadline, resolution: " " })).toEqual({ error: "validation" });
  expect(await addNoteAction({ ...note, body: "  " })).toEqual({ error: "validation" });
  for (const write of [addMovement, closeDeadline, closeAirDeadline, addNote]) expect(write).not.toHaveBeenCalled();
});

test("R7 uploads accept only JPG, PNG or WebP files up to 5 MB, with a numeric version", async () => {
  as("reservas");
  const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.jpg", { type: "image/jpeg" });
  const pdf = new File([new Uint8Array(10)], "doc.pdf", { type: "application/pdf" });
  for (const form of [upload(big), upload(pdf), upload(null), upload(undefined, "x"), "not a form"]) {
    expect(await uploadAttachmentAction(form as FormData)).toEqual({ error: "validation" });
  }
  expect(uploadAttachment).not.toHaveBeenCalled();
});

test("R4 stale versions come back as conflicts for notes, uploads, movements and deadlines; nothing is revalidated", async () => {
  as("administrador");
  vi.mocked(addNote).mockResolvedValue({ error: "conflict" });
  vi.mocked(uploadAttachment).mockResolvedValue({ error: "conflict" });
  vi.mocked(addMovement).mockResolvedValue({ error: "conflict" });
  vi.mocked(closeDeadline).mockResolvedValue({ error: "conflict" });
  vi.mocked(closeAirDeadline).mockResolvedValue({ error: "conflict" });
  expect(await addNoteAction(note)).toEqual({ error: "conflict" });
  expect(await uploadAttachmentAction(upload())).toEqual({ error: "conflict" });
  expect(await addMovementAction(movement)).toEqual({ error: "conflict" });
  expect(await closeDeadlineAction(extraDeadline)).toEqual({ error: "conflict" });
  expect(await closeDeadlineAction(airDeadline)).toEqual({ error: "conflict" });
  expect(revalidatePath).not.toHaveBeenCalled();
});
