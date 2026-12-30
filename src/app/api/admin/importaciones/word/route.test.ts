import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { createProgramFromWordAction, saveWordDeparturesAction } from "../../../../admin/programas/actions";
import { countries, departures, programs, sessions, users } from "../../../../../db/schema";
import { registerTestSchema } from "../../../../../db/test-schema";
import { hashPassword } from "../../../../../lib/auth/password";
import { createSession, hashToken, type Role } from "../../../../../lib/auth/session";
import { PERMISSIONS } from "../../../../../lib/content/permissions";
import { internalFormat } from "../../../../../lib/imports/fixtures/internal-format";
import type { WordPreview } from "../../../../../lib/imports/word";
import { POST } from "./route";

const cookie = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: cookie.value }) }) }));

const { db } = registerTestSchema();
const tokens = new Map<Role | "restricted", string>();
const fixture = readFileSync(new URL("../../../../../lib/imports/fixtures/anonymized-program.docx", import.meta.url));
const url = "http://internal.example/api/admin/importaciones/word";
const origin = "http://internal.example";
const countryId = randomUUID();

beforeAll(async () => {
  const passwordHash = await hashPassword("Synthetic fixture password 011");
  const roles = ["administrador", "producto", "marketing", "reservas", "ventas", "restricted"] as const;
  const records = await db.insert(users).values(roles.map((role) => ({
    email: "word-" + role + "-" + randomUUID() + "@example.invalid", passwordHash,
    role: role === "restricted" ? "administrador" : role, mustChangePassword: role === "restricted",
  }))).returning({ id: users.id, role: users.role, mustChangePassword: users.mustChangePassword });
  await Promise.all(records.map(async (record) => {
    tokens.set(record.mustChangePassword ? "restricted" : record.role, (await createSession(record.id, db)).token);
  }));
  await db.insert(countries).values({ id: countryId, name: "República Nube", cities: ["Villa Ámbar", "Puerto Nube"] });
});

beforeEach(() => { cookie.value = tokens.get("administrador")!; });

function upload(options: { headers?: HeadersInit; name?: string; files?: number; bytes?: Uint8Array<ArrayBuffer> } = {}) {
  const form = new FormData();
  for (let i = 0; i < (options.files ?? 1); i++) {
    form.append("file", new File([options.bytes ?? new Uint8Array(fixture)], options.name ?? "fixture.docx"));
  }
  return new Request(url, { method: "POST", headers: options.headers ?? { origin }, body: form });
}

test.each([
  [undefined, 401], ["restricted", 403], ["marketing", 403], ["reservas", 403], ["ventas", 403],
] as const)("verifica sesión y permiso para %s antes de leer el multipart", async (role, status) => {
  cookie.value = role ? tokens.get(role)! : "";
  const request = upload();
  expect((await POST(request)).status).toBe(status);
  expect(request.bodyUsed).toBe(false);
});

test("rechaza una sesión vencida sin modificarla", async () => {
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.role, "producto"));
  const { token } = await createSession(user.id, db);
  const id = hashToken(token);
  await db.update(sessions).set({ expiresAt: new Date(0) }).where(eq(sessions.id, id));
  cookie.value = token;
  const request = upload();
  expect((await POST(request)).status).toBe(401);
  expect(request.bodyUsed).toBe(false);
  expect(await db.select({ id: sessions.id }).from(sessions).where(eq(sessions.id, id))).toHaveLength(1);
});

test.each([
  { origin: "https://other.example" },
  { origin: "http://internal.example", "sec-fetch-site": "cross-site" },
  { "sec-fetch-site": "same-site" },
  {},
])("bloquea POST sin evidencia de mismo origen", async (headers) => {
  const request = upload({ headers: new Headers(Object.entries(headers).filter((entry): entry is [string, string] => entry[1] !== undefined)) });
  expect((await POST(request)).status).toBe(403);
  expect(request.bodyUsed).toBe(false);
});

test.each(["administrador", "producto"] as const)("autoriza %s tras el proxy y propone IDs de catálogo", async (role) => {
  cookie.value = tokens.get(role)!;
  const res = await POST(upload({ headers: { origin: "https://cms.example", host: "cms.example", "x-forwarded-proto": "https" } }));
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(await res.json()).toMatchObject({ data: { blocks: {
    general: { data: { mtpeCode: 990011, countryIds: [countryId] } },
    rates: { data: [{ amount: 1250.5 }, { amount: 1480.25 }] },
  } } });
});

test("023 R15: separa los permisos de salidas y de tarifas en la respuesta", async () => {
  const allowed = vi.spyOn(PERMISSIONS["departures.write"], "includes").mockReturnValue(false);
  try {
    const res = await POST(upload());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ data: { blocks: {
      departures: { data: [], issues: [{ code: "forbidden" }] },
      rates: { data: [{ amount: 1250.5 }, { amount: 1480.25 }] },
    } } });
  } finally {
    allowed.mockRestore();
  }
});

test("023 R15: un rol sin permisos de tarifas puede revisar y guardar salidas", async () => {
  cookie.value = tokens.get("producto")!;
  const denyRates = vi.spyOn(PERMISSIONS["rates.write"], "includes").mockReturnValue(false);
  try {
    const res = await POST(upload({ bytes: new Uint8Array(internalFormat()) }));
    expect(res.status).toBe(200);
    const { data: { blocks } } = await res.json() as { data: WordPreview };
    for (const block of ["rates", "hotels", "supplements", "notes"] as const) {
      expect(blocks[block]).toMatchObject({ data: [], issues: [{ code: "forbidden" }] });
    }
    const rows = blocks.departures.data;
    expect(rows).toMatchObject([
      { date: expect.stringMatching(/^\d{4}-04-08$/), priceDouble: 500 },
      { date: expect.stringMatching(/^\d{4}-04-18$/), priceDouble: 520 },
    ]);

    const rowsWithQuota = rows.map((row, index) => ({ ...row, quota: index === 0 ? 0 : 24 }));
    const draft = await createProgramFromWordAction({ mtpeCode: 990023, title: "Circuito Prisma", days: 3, nights: 2 }, { departures: rowsWithQuota });
    expect(draft).toMatchObject({ departures: { created: 2, skipped: [] } });
    if ("error" in draft) throw new Error(draft.error);
    const [{ id }] = await db.insert(programs).values({ mtpeCode: 990024, title: "Circuito Nube", days: 3, nights: 2 })
      .returning({ id: programs.id });
    expect(await saveWordDeparturesAction(id, 1, rowsWithQuota)).toEqual({ version: 2, created: 2, skipped: [] });
    for (const programId of [draft.id, id]) {
      expect(await db.select({ date: departures.date, priceDouble: departures.priceDouble, quota: departures.quota })
        .from(departures).where(eq(departures.programId, programId)).orderBy(departures.date)).toEqual([
        { date: rows[0].date, priceDouble: "500.00", quota: rowsWithQuota[0].quota },
        { date: rows[1].date, priceDouble: "520.00", quota: rowsWithQuota[1].quota },
      ]);
    }
  } finally {
    denyRates.mockRestore();
  }
});

test.each([
  ["sin archivo", () => upload({ files: 0 }), 400, "VALIDATION_ERROR"],
  ["varios archivos", () => upload({ files: 2 }), 400, "VALIDATION_ERROR"],
  ["otra extensión", () => upload({ name: "archivo.doc" }), 400, "VALIDATION_ERROR"],
  ["contenido inválido", () => upload({ bytes: new Uint8Array([1, 2, 3]) }), 400, "invalid_zip"],
  ["sobredimensionado sin Content-Length", () => upload({ bytes: new Uint8Array(10 * 1024 * 1024 + 1) }), 413, "PAYLOAD_TOO_LARGE"],
] as const)("devuelve un mensaje recuperable ante %s", async (_kind, request, status, code) => {
  const res = await POST(request());
  expect(res.status).toBe(status);
  expect(await res.json()).toMatchObject({ error: { code, message: expect.any(String) } });
});

function pendingUpload() {
  const started = Promise.withResolvers<void>();
  let close!: () => void;
  let pulled = false;
  const pending = new ReadableStream<Uint8Array>({
    start(controller) { close = () => controller.close(); },
    pull(controller) {
      if (pulled) return new Promise<void>(() => {});
      pulled = true;
      controller.enqueue(new TextEncoder().encode("--test\r\n"));
      started.resolve();
    },
  }, { highWaterMark: 0 });
  const headers = { "content-type": "multipart/form-data; boundary=test", origin };
  const request = new Request(url, { method: "POST", body: pending, headers, duplex: "half" } as RequestInit);
  return { request, started: started.promise, close };
}

test("rechaza el tercer análisis sin cola y libera la plaza al terminar", async () => {
  const first = pendingUpload(), second = pendingUpload();
  const pending = [POST(first.request), POST(second.request)];
  try {
    await Promise.race([
      Promise.all([first.started, second.started]),
      Promise.race(pending).then((res) => { throw new Error("La carga terminó antes de saturar la ruta: " + res.status); }),
    ]);
    const busy = await POST(upload());
    expect(busy.status).toBe(429);
    expect(await busy.json()).toMatchObject({ error: { code: "busy" } });
  } finally {
    first.close();
    second.close();
    await Promise.all(pending);
  }
  expect((await POST(upload())).status).toBe(200);
});

test("cancela la lectura si el multipart no acaba dentro del plazo", async () => {
  const pending = pendingUpload();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    let completed = false;
    const response = POST(pending.request).then((res) => {
      completed = true;
      return res;
    });
    await Promise.race([pending.started, response]);
    await vi.advanceTimersByTimeAsync(4_999);
    expect(completed).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const res = await response;
    expect(res.status).toBe(408);
    expect(await res.json()).toMatchObject({ error: { code: "timeout" } });
  } finally {
    vi.useRealTimers();
  }
  expect((await POST(upload())).status).toBe(200);
});
