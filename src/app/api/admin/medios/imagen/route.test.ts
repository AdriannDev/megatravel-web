import { beforeEach, expect, test, vi } from "vitest";
import { type Role, validateSessionToken } from "../../../../../lib/auth/session";
import { uploadImage } from "../../../../../lib/media/assets";
import { POST } from "./route";

const cookie = vi.hoisted(() => ({ value: "t" as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }) }));
vi.mock(import("../../../../../lib/auth/session"), async (real) => ({ ...(await real()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../../../lib/media/assets"), async (real) => ({ ...(await real()), uploadImage: vi.fn() }));
const origin = "https://x.test";
const imageUrl = `${origin}/api/admin/medios/imagen`;
const imageRequest = (folder: string, headers: HeadersInit = { origin }) => {
  const form = new FormData();
  for (const [k, v] of [["file", new File([new Uint8Array(4)], "a.png")], ["folder", folder], ["title", "Roma"]] as const) form.set(k, v);
  return new Request(imageUrl, { method: "POST", body: form, headers });
};
const post = (folder: string) => POST(imageRequest(folder));
const as = (role: Role | null) => vi.mocked(validateSessionToken).mockResolvedValue(role && { userId: "u", role });
const outcome = (response: Promise<Response>) =>
  response.then(async (res) => [res.status, ((await res.json()) as { error?: { code: string } }).error?.code ?? "ok"]);
beforeEach(() => {
  vi.clearAllMocks();
  cookie.value = "t";
  vi.mocked(uploadImage).mockResolvedValue({ id: "a" } as never);
});

// Spec 014 R2 and D5: refusals happen before uploadImage, the only path to R2 and the database.
test.each([
  [null, "programas", 401, "UNAUTHENTICATED"],
  ["ventas", "banners", 403, "FORBIDDEN"],
  ["reservas", "programas", 403, "FORBIDDEN"],
  ["producto", "banners", 201, "ok"],
  ["producto", "programas", 201, "ok"],
  ["marketing", "banners", 201, "ok"],
  ["administrador", "banners", 201, "ok"],
] as const)("%s uploading to %s answers %i %s", async (role, folder, status, code) => {
  as(role);
  expect(await outcome(post(folder))).toEqual([status, code]);
  expect(uploadImage).toHaveBeenCalledTimes(status === 201 ? 1 : 0);
});

test("no cookie is 401 without a session lookup; service errors map to 400 and 502", async () => {
  cookie.value = undefined;
  expect(await outcome(post("programas"))).toEqual([401, "UNAUTHENTICATED"]);
  expect(validateSessionToken).not.toHaveBeenCalled();
  cookie.value = "t";
  as("administrador");
  vi.mocked(uploadImage).mockResolvedValueOnce({ error: "validation" }).mockResolvedValueOnce({ error: "storage" });
  expect(await outcome(post("programas"))).toEqual([400, "VALIDATION_ERROR"]);
  expect(await outcome(post("programas"))).toEqual([502, "STORAGE_ERROR"]);
  expect(uploadImage).toHaveBeenCalledTimes(2);
});

test("a temporary Administrator session cannot upload images", async () => {
  const restricted = { userId: "u", role: "administrador", mustChangePassword: true } as const;
  vi.mocked(validateSessionToken).mockResolvedValue(restricted);
  expect(await outcome(post("programas"))).toEqual([403, "FORBIDDEN"]);
  expect(uploadImage).not.toHaveBeenCalled();
});

test.each<[string, HeadersInit, number]>([
  ["matching origin", { origin }, 201],
  ["same-origin fetch metadata", { "sec-fetch-site": "same-origin" }, 201],
  ["different origin", { origin: "https://elsewhere.test" }, 403],
  ["cross-site fetch metadata", { origin, "sec-fetch-site": "cross-site" }, 403],
  ["same-site fetch metadata", { origin, "sec-fetch-site": "same-site" }, 403],
  ["no origin evidence", {}, 403],
  ["forwarded HTTPS origin", { origin: "https://cms.test", host: "internal.test", "x-forwarded-host": "CMS.test:443", "x-forwarded-proto": "https" }, 201],
])("validates origin evidence for an image upload with %s", async (_scenario, headers, status) => {
  as("administrador");
  const request = imageRequest("programas", headers);
  expect((await POST(request)).status).toBe(status);
  expect(request.bodyUsed).toBe(status === 201);
  expect(uploadImage).toHaveBeenCalledTimes(status === 201 ? 1 : 0);
});

test("without Content-Length the body is counted while read: past 10 MB it is 413 and the stream is not drained", async () => {
  as("administrador");
  let pulled = 0;
  const stream = new ReadableStream<Uint8Array>({ pull: (c) => void (++pulled > 40 ? c.close() : c.enqueue(new Uint8Array(512 * 1024))) });
  const headers = { "content-type": "multipart/form-data; boundary=x", origin };
  const request = new Request(imageUrl, { method: "POST", body: stream, headers, duplex: "half" } as RequestInit);
  expect(request.headers.get("content-length")).toBeNull();
  expect(await outcome(POST(request))).toEqual([413, "PAYLOAD_TOO_LARGE"]);
  expect(pulled).toBeLessThan(25);
  expect(uploadImage).not.toHaveBeenCalled();
});

test("R2: the whole multipart body may be 10 MiB exactly; one byte more is 413 even without Content-Length", async () => {
  as("administrador");
  const send = (total: number) => {
    const text = new TextEncoder(), body = new Uint8Array(total), tail = text.encode("\r\n--x--\r\n");
    body.set(text.encode(`--x\r\nContent-Disposition: form-data; name="folder"\r\n\r\nprogramas\r\n--x\r\nContent-Disposition: form-data; name="file"; filename="a.png"\r\n\r\n`));
    body.set(tail, total - tail.length);
    const stream = new ReadableStream<Uint8Array>({ start: (c) => void (c.enqueue(body), c.close()) });
    const headers = { "content-type": "multipart/form-data; boundary=x", origin };
    return POST(new Request(imageUrl, { method: "POST", body: stream, headers, duplex: "half" } as RequestInit));
  };
  expect(await outcome(send(10_485_760))).toEqual([201, "ok"]);
  expect(await outcome(send(10_485_761))).toEqual([413, "PAYLOAD_TOO_LARGE"]);
  expect(uploadImage).toHaveBeenCalledOnce();
});
