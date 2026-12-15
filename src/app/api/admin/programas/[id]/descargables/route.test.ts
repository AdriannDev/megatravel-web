import { beforeEach, expect, test, vi } from "vitest";
import { revalidateTag } from "next/cache";
import { validateSessionToken } from "../../../../../../lib/auth/session";
import { PUBLIC_CATALOG_TAG } from "../../../../../../lib/content/cache";
import { uploadProgramDownload } from "../../../../../../lib/media/downloads";
import { POST } from "./route";

vi.mock("next/headers", () => ({ cookies: async () => new Map([["__Host-session", { value: "session" }]]) }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock(import("../../../../../../lib/auth/session"), async (load) => ({ ...await load(), validateSessionToken: vi.fn() }));
vi.mock(import("../../../../../../lib/media/downloads"), () => ({ uploadProgramDownload: vi.fn() }));

const userId = "00000000-0000-4000-8000-000000000001";
const context = { params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000002" }) };
const url = "http://localhost/descargables";
const origin = "http://localhost";
const session = vi.mocked(validateSessionToken);

beforeEach(() => {
  vi.resetAllMocks();
  session.mockResolvedValue({ userId, role: "marketing" });
});

function upload(kind: string, file: File, headers: HeadersInit = { origin }) {
  const form = new FormData();
  form.set("kind", kind);
  form.set("version", "1");
  form.set("file", file);
  return new Request(url, { method: "POST", body: form, headers });
}

test.each<[string, HeadersInit]>([
  ["cross-site evidence", { Origin: "https://elsewhere.test", "Sec-Fetch-Site": "cross-site" }],
  ["no origin evidence", {}],
])("006 B2: rejects an upload with %s before multipart parsing", async (_case, headers) => {
  const request = upload("conditions", new File(["%PDF-1.7"], "condiciones.pdf"), headers);
  expect((await POST(request, context)).status).toBe(403);
  expect(request.bodyUsed).toBe(false);
  expect(uploadProgramDownload).not.toHaveBeenCalled();
});

test("006 B2: the multipart endpoint accepts conditions PDFs and invalidates the catalog", async () => {
  vi.mocked(uploadProgramDownload).mockResolvedValue({ kind: "conditions", mode: "upload", url: "https://media.test/condiciones.pdf", fileName: "condiciones.pdf", bytes: 8, version: 2 });
  const request = upload("conditions", new File(["%PDF-1.7"], "condiciones.pdf"), { Origin: "http://localhost", "Sec-Fetch-Site": "same-origin" });
  expect((await POST(request, context)).status).toBe(201);
  expect(uploadProgramDownload).toHaveBeenCalledWith({ programId: (await context.params).id, version: 1, kind: "conditions", file: expect.any(File) }, userId);
  expect(revalidateTag).toHaveBeenCalledWith(PUBLIC_CATALOG_TAG, { expire: 0 });
});

test("010 D4: caps a 26 MiB stream without Content-Length and cancels it before reading to the end", async () => {
  const chunk = new Uint8Array(1024 * 1024);
  let count = 0;
  let cancelled = false;
  const stream = new ReadableStream({
    pull(controller) { if (count++ === 26) controller.close(); else controller.enqueue(chunk); },
    cancel() { cancelled = true; },
  });
  const init: RequestInit & { duplex: "half" } = {
    method: "POST", duplex: "half", body: stream, headers: { "Content-Type": "multipart/form-data; boundary=test", origin },
  };
  const response = await POST(new Request(url, init), context);
  expect(response.status).toBe(413);
  expect(await response.json()).toMatchObject({ error: { code: "PAYLOAD_TOO_LARGE" } });
  expect(cancelled).toBe(true);
  expect(count).toBeLessThan(26);
});

test.each(["ventas", "reservas"] as const)("010 D16: %s is denied before reading the upload body", async (role) => {
  session.mockResolvedValue({ userId, role });
  const request = upload("pdf", new File(["%PDF-1.7"], "programa.pdf"));
  expect((await POST(request, context)).status).toBe(403);
  expect(request.bodyUsed).toBe(false);
});

test("010 D15: a file upload cannot create social content", async () => {
  const response = await POST(upload("social", new File(["%PDF-1.7"], "programa.pdf")), context);
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: "VALIDATION_ERROR" } });
  expect(uploadProgramDownload).not.toHaveBeenCalled();
});

test("010 B5: unauthenticated uploads return 401 before reading the body", async () => {
  session.mockResolvedValue(null);
  const request = upload("pdf", new File(["%PDF-1.7"], "programa.pdf"));
  expect((await POST(request, context)).status).toBe(401);
  expect(request.bodyUsed).toBe(false);
});

test("a temporary Administrator session cannot upload downloads", async () => {
  const restricted = { userId, role: "administrador", mustChangePassword: true } as const;
  session.mockResolvedValue(restricted);
  vi.mocked(uploadProgramDownload).mockResolvedValue({ error: "storage" });
  const request = upload("pdf", new File(["%PDF-1.7"], "programa.pdf"));
  expect((await POST(request, context)).status).toBe(403);
  expect(request.bodyUsed).toBe(false);
  expect(uploadProgramDownload).not.toHaveBeenCalled();
});

test.each([["conflict", 409, "CONFLICT"], ["storage", 502, "STORAGE_ERROR"]] as const)(
  "010 B5: %s returns %i and keeps the cache",
  async (error, status, code) => {
    vi.mocked(uploadProgramDownload).mockResolvedValue({ error });
    const response = await POST(upload("pdf", new File(["%PDF-1.7"], "programa.pdf")), context);
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ error: { code } });
    expect(revalidateTag).not.toHaveBeenCalled();
  },
);

test.each(["administrador", "producto", "marketing"] as const)("010 D16: %s uploads and expires the catalog cache", async (role) => {
  session.mockResolvedValue({ userId, role });
  const result = { kind: "pdf", mode: "upload", url: "https://media.test/programa.pdf", fileName: "programa.pdf", bytes: 8, version: 2 } as const;
  vi.mocked(uploadProgramDownload).mockResolvedValue(result);
  const response = await POST(upload("pdf", new File(["%PDF-1.7"], "programa.pdf")), context);
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ data: result });
  expect(uploadProgramDownload).toHaveBeenCalledWith({ programId: (await context.params).id, version: 1, kind: "pdf", file: expect.any(File) }, userId);
  expect(revalidateTag).toHaveBeenCalledWith(PUBLIC_CATALOG_TAG, { expire: 0 });
});
