import { revalidatePath } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { validateSessionToken } from "../../../../../lib/auth/session";
import { uploadAttachment } from "../../../../../lib/operations/attachments";
import { POST } from "./route";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock(import("../../../../../lib/auth/session"), async (original) => ({ ...(await original()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../../../lib/operations/attachments"), () => ({ uploadAttachment: vi.fn() }));

const URL = "https://example.test/api/admin/operaciones/adjuntos";
const origin = "https://example.test";
const DEPARTURE = "00000000-0000-4000-8000-000000000001";
const MIB = 1024 * 1024;
const png = (size = 4) => new File([new Uint8Array(size)], "a.png", { type: "image/png" });
const bookingSession = { userId: "user-1", role: "reservas" } as const;
const privateAttachment = { id: "img-1", storageKey: "operations/private.jpg", url: "https://signed.example/private.jpg" } as never;

function post(files = [png()], version = "7") {
  const form = new FormData();
  form.set("departureId", DEPARTURE);
  form.set("version", version);
  for (const file of files) form.append("file", file);
  return POST(new Request(URL, { method: "POST", body: form, headers: { origin } }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(validateSessionToken).mockResolvedValue(bookingSession);
  vi.mocked(uploadAttachment).mockImplementation(async ({ version }) => ({ attachment: privateAttachment, operationVersion: version + 1 }));
});

test.each([
  [null, 401],
  ["marketing", 403],
  ["ventas", 403],
  ["producto", 403],
  ["reservas", 201],
  ["administrador", 201],
] as const)("%s receives %i according to bookings.write", async (role, status) => {
  vi.mocked(validateSessionToken).mockResolvedValue(role && { userId: "user-1", role });
  const response = await post();
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual(status === 201 ? { ok: true, version: 8 } : { error: "forbidden" });
  expect(uploadAttachment).toHaveBeenCalledTimes(status === 201 ? 1 : 0);
});

test.each([4 * MIB, 5 * MIB])("accepts a %i-byte PNG and returns only the version", async (size) => {
  const response = await post([png(size)]);
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ ok: true, version: 8 });
  expect(uploadAttachment).toHaveBeenCalledExactlyOnceWith({ departureId: DEPARTURE, version: 7, file: expect.objectContaining({ size, type: "image/png" }) });
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/admin/operaciones", "layout");
});

test("a temporary Administrator session cannot upload private attachments", async () => {
  const restricted = { userId: "u", role: "administrador", mustChangePassword: true } as const;
  vi.mocked(validateSessionToken).mockResolvedValue(restricted);
  expect((await post()).status).toBe(403);
  expect(uploadAttachment).not.toHaveBeenCalled();
});

test("requires origin evidence to upload attachments", async () => {
  const request = new Request(URL, { method: "POST", body: new FormData() });
  expect((await POST(request)).status).toBe(403);
  expect(request.bodyUsed).toBe(false);
  expect(uploadAttachment).not.toHaveBeenCalled();
});

test("rejects a 6 MiB file without calling the attachment service", async () => {
  const response = await post([png(6 * MIB)]);
  expect(response.status).toBe(413);
  expect(await response.json()).toEqual({ error: "validation" });
  expect(uploadAttachment).not.toHaveBeenCalled();
});

test("checks the declared multipart size before reading the body", async () => {
  const request = new Request(URL, { method: "POST", body: new FormData(), headers: { "content-length": String(100 * MIB), origin } });
  const response = await POST(request);
  expect(response.status).toBe(413);
  expect(request.bodyUsed).toBe(false);
  expect(uploadAttachment).not.toHaveBeenCalled();
});

test("cancels an oversized body without a Content-Length header", async () => {
  const cancel = vi.fn();
  const chunk = new Uint8Array(MIB);
  const body = new ReadableStream({ pull: (controller) => controller.enqueue(chunk), cancel });
  const request = new Request(URL, {
    method: "POST", body, headers: { "content-type": "multipart/form-data; boundary=upload", origin }, duplex: "half",
  } as RequestInit);
  const response = await POST(request);
  expect(response.status).toBe(413);
  expect(cancel).toHaveBeenCalledOnce();
  expect(uploadAttachment).not.toHaveBeenCalled();
});

test("rejects invalid file types, missing files and invalid versions before any write", async () => {
  const pdf = new File(["PDF"], "a.pdf", { type: "application/pdf" });
  for (const [files, version] of [[[png(), pdf], "7"], [[], "7"], [[png()], "x"]] as const) {
    const response = await post([...files], version);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "validation" });
  }
  expect(uploadAttachment).not.toHaveBeenCalled();
});

test("chains operation versions across the files in one request", async () => {
  const response = await post([png(4 * MIB), png(4 * MIB)]);
  expect(await response.json()).toEqual({ ok: true, version: 9 });
  expect(vi.mocked(uploadAttachment).mock.calls.map(([input]) => input.version)).toEqual([7, 8]);
  expect(revalidatePath).toHaveBeenCalledOnce();
});

test("returns 409 on a stale version, stops the batch and skips revalidation", async () => {
  vi.mocked(uploadAttachment).mockResolvedValueOnce({ error: "conflict" });
  const response = await post([png(), png()]);
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: "conflict" });
  expect(uploadAttachment).toHaveBeenCalledOnce();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("revalidates written attachments when a later file fails", async () => {
  vi.mocked(uploadAttachment)
    .mockResolvedValueOnce({ attachment: privateAttachment, operationVersion: 8 })
    .mockResolvedValueOnce({ error: "conflict" });
  const response = await post([png(), png(), png()]);
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: "conflict" });
  expect(uploadAttachment).toHaveBeenCalledTimes(2);
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/admin/operaciones", "layout");
});

test("redacts errors thrown by the attachment service", async () => {
  vi.mocked(uploadAttachment).mockRejectedValue(new Error("operations/private.jpg"));
  await expect(post()).rejects.toThrow(/^uploadAttachment: database error$/);
});
