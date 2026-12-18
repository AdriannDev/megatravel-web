import { eq } from "drizzle-orm";
import sharp from "sharp";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { POST } from "../../app/admin/selector-medios/[contexto]/route";
import { getDb } from "../../db/client";
import { mediaAssets, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { validateSessionToken } from "../auth/session";
import { IMAGE_MAX_BYTES } from "./assets";
import { handlePickerImageUpload, type PickerContext, type PickerFilters } from "./picker";
import { listPickerMediaAction } from "./picker-actions";
import { putMediaObject } from "./storage";

vi.mock("next/headers", () => ({ cookies: async () => new Map([["__Host-session", { value: "session" }]]) }));
vi.mock(import("../auth/session"), async (load) => ({ ...await load(), validateSessionToken: vi.fn() }));
vi.mock(import("./storage"), async (load) => ({
  ...await load(),
  putMediaObject: vi.fn().mockResolvedValue(undefined),
}));

registerTestSchema();
const userId = "00000000-0000-4000-8000-000000000001";
let image: Uint8Array<ArrayBuffer>;

beforeAll(async () => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
  image = new Uint8Array(await sharp({ create: { width: 2, height: 2, channels: 3, background: "#224488" } }).png().toBuffer());
  const passwordHash = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
  await getDb().insert(users).values({ id: userId, role: "administrador", email: "picker@media.test", passwordHash });
});

beforeEach(() => {
  vi.clearAllMocks();
});

function uploadRequest(bytes = image, headers: HeadersInit = { origin: "http://localhost" }) {
  const form = new FormData();
  form.set("file", new File([bytes], "image.png", { type: "image/png" }));
  form.set("title", "Imagen del selector");
  form.set("alt", "Foto de viaje");
  return new Request("http://localhost/media", { method: "POST", body: form, headers });
}

test("requires a completed password change to list picker items", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId, role: "administrador", mustChangePassword: true });
  expect(await listPickerMediaAction("banners")).toEqual({ error: "forbidden" });
});

test("requires a completed password change to upload picker images", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId, role: "administrador", mustChangePassword: true });
  const request = uploadRequest();
  const response = await POST(request, { params: Promise.resolve({ contexto: "banners" }) });
  expect(response.status).toBe(403);
  expect(request.bodyUsed).toBe(false);
  expect(putMediaObject).not.toHaveBeenCalled();
});

test("requires origin evidence to upload picker images", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId, role: "administrador" });
  const request = uploadRequest(image, {});
  expect((await POST(request, { params: Promise.resolve({ contexto: "banners" }) })).status).toBe(403);
  expect(request.bodyUsed).toBe(false);
  expect(putMediaObject).not.toHaveBeenCalled();
});

test.each([
  ["administrador", true, true],
  ["producto", true, true],
  ["marketing", true, false],
  ["reservas", false, false],
  ["ventas", false, false],
] as const)("018 B7: %s can list and upload only in its authorized contexts", async (role, banners, tours) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId, role });
  for (const [context, allowed, folder] of [["banners", banners, "banners"], ["tours", tours, "tours_opcionales"], ["aerolineas", tours, "aerolineas"]] as const) {
    const picker: PickerContext = context;
    const page = await listPickerMediaAction(picker, { folder } satisfies PickerFilters);
    const request = uploadRequest();
    const response = await handlePickerImageUpload(context, request);
    if (!allowed) {
      expect(page).toEqual({ error: "forbidden" });
      expect(response.status).toBe(403);
      expect(request.bodyUsed).toBe(false);
      continue;
    }
    expect(page).toMatchObject({ items: expect.any(Array), nextPage: null });
    expect(response.status).toBe(201);
    const { data } = await response.json();
    expect(data).toMatchObject({ id: expect.any(String), folder, kind: "image", mimeType: "image/webp" });
    const [saved] = await getDb().select().from(mediaAssets).where(eq(mediaAssets.id, data.id));
    expect(saved).toMatchObject({ folder, createdBy: userId, title: "Imagen del selector" });
    expect(putMediaObject).toHaveBeenCalledWith(saved.objectKey, expect.any(Uint8Array), "image/webp");
  }
  expect(putMediaObject).toHaveBeenCalledTimes(Number(banners) + 2 * Number(tours));
});

test("limits airline picker results to airline images on the server", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId, role: "producto" });
  await handlePickerImageUpload("banners", uploadRequest());
  const { data } = await (await handlePickerImageUpload("aerolineas", uploadRequest())).json();
  const page = await listPickerMediaAction("aerolineas");
  expect(page).toMatchObject({ items: expect.arrayContaining([expect.objectContaining({ id: data.id })]) });
  if ("items" in page) expect(page.items.every((item) => item.folder === "aerolineas" && item.kind === "image")).toBe(true);
  for (const filters of [{ folder: "banners" }, { kind: "video" }]) {
    expect(await listPickerMediaAction("aerolineas", filters)).toEqual({ error: "validation" });
  }
});

test("018 B7: filters by folder and kind, with stable pages and public URLs", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId, role: "marketing" });
  const base = { kind: "video", source: "external", externalUrl: "https://youtu.be/x", title: "Video", mimeType: "video/mp4", bytes: 0 } as const;
  const [first, second] = await getDb().insert(mediaAssets).values([
    { ...base, folder: "programas", createdAt: new Date("2026-12-12T00:00:00Z") },
    { ...base, folder: "programas", createdAt: new Date("2026-12-12T01:00:00Z") },
    { ...base, folder: "banners" },
  ]).returning();
  const filters = { folder: "programas", kind: "video", pageSize: 1 } satisfies PickerFilters;
  expect(await listPickerMediaAction("banners", filters)).toMatchObject({
    items: [{ id: second.id, url: base.externalUrl, kind: "video" }], nextPage: 2,
  });
  expect(await listPickerMediaAction("banners", { ...filters, page: 2 })).toMatchObject({ items: [{ id: first.id }], nextPage: null });
  expect(await listPickerMediaAction("banners", { ...filters, kind: "image" })).toEqual({ items: [], nextPage: null });
  expect(await listPickerMediaAction("banners", { ...filters, page: 0 })).toEqual({ error: "validation" });
  expect(await listPickerMediaAction("banners", { ...filters, folder: "unknown" })).toEqual({ error: "validation" });
});

test("018 B7: checks the session before reading and rejects oversized or invalid image uploads", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue(null);
  const anonymous = uploadRequest();
  expect(await listPickerMediaAction("tours")).toEqual({ error: "unauthenticated" });
  expect((await handlePickerImageUpload("tours", anonymous)).status).toBe(401);
  expect(anonymous.bodyUsed).toBe(false);

  vi.mocked(validateSessionToken).mockResolvedValue({ userId, role: "producto" });
  expect((await handlePickerImageUpload("tours", uploadRequest(new Uint8Array(IMAGE_MAX_BYTES + 1)))).status).toBe(413);
  const oversizedStream: RequestInit & { duplex: "half" } = {
    method: "POST", duplex: "half", headers: { "Content-Type": "multipart/form-data; boundary=image", origin: "http://localhost" },
    body: new ReadableStream({ pull: (controller) => controller.enqueue(new Uint8Array(1024 * 1024)) }),
  };
  expect((await handlePickerImageUpload("tours", new Request("http://localhost/media", oversizedStream))).status).toBe(413);
  expect((await handlePickerImageUpload("tours", uploadRequest(new Uint8Array([1, 2, 3])))).status).toBe(400);
  expect(putMediaObject).not.toHaveBeenCalled();
});

test.each(["administrador", "producto", "marketing", "ventas", "reservas"] as const)(
  "010 B4: %s can search or upload in program pickers according to program_media.write", async (role) => {
    vi.mocked(validateSessionToken).mockResolvedValue({ userId, role });
    for (const [context, folder] of [["programas", "programas"], ["pasajeros", "experiencias_pasajeros"]] as const) {
      const response = await handlePickerImageUpload(context, uploadRequest());
      if (role === "ventas" || role === "reservas") {
        expect(response.status).toBe(403);
        expect(await listPickerMediaAction(context, { search: "SELECTOR" })).toEqual({ error: "forbidden" });
      } else {
        expect(response.status).toBe(201);
        const { data } = await response.json();
        expect(data.folder).toBe(folder);
        expect(await listPickerMediaAction(context, { folder, search: "SELECTOR" })).toMatchObject({
          items: expect.arrayContaining([expect.objectContaining({ id: data.id })]),
        });
        expect(await listPickerMediaAction(context, { folder, search: "%" })).toEqual({ items: [], nextPage: null });
      }
    }
  },
);
