import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../../../../db/client";
import { departures, programs, users } from "../../../../../db/schema";
import { registerTestSchema } from "../../../../../db/test-schema";
import { createSession, type Role } from "../../../../../lib/auth/session";
import { POST } from "./route";

registerTestSchema();

const cookie = vi.hoisted(() => ({ token: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => name === "__Host-session" && cookie.token ? { value: cookie.token } : undefined }),
}));
vi.mock(import("next/cache"), async (original) => ({ ...await original(), revalidateTag: vi.fn() }));

const url = "https://cms.example.test/api/admin/importaciones/csv";
const programCsv = "mtpe;titulo;dias;noches;destino\n211021000;Perú;2;1;\n";
const tokens = new Map<Role | "restricted" | "inactive", string>();
let publishedId: string;

beforeAll(async () => {
  const nonce = randomUUID();
  const roles = ["producto", "administrador", "marketing", "reservas", "ventas", "restricted", "inactive"] as const;
  const records = await getDb().insert(users).values(roles.map((role) => ({
    role: role === "restricted" || role === "inactive" ? "producto" as const : role,
    email: `${role}-${nonce}@example.test`, passwordHash: `$argon2id$v=19$m=19456,t=2,p=1$${"Q".repeat(21)}A$${"Q".repeat(42)}A`,
    active: role !== "inactive", mustChangePassword: role === "restricted",
  }))).returning();
  for (const [index, role] of roles.entries()) tokens.set(role, (await createSession(records[index].id)).token);
  const [program] = await getDb().insert(programs).values({ mtpeCode: 211021001, title: "Ejemplo", days: 3, nights: 2, state: "publicado" }).returning();
  const [departure] = await getDb().insert(departures).values({
    programId: program.id, date: "2030-03-17", quotaVisible: true, priceDouble: "1490.00", state: "publicado",
  }).returning();
  publishedId = departure.id;
});

beforeEach(() => {
  cookie.token = tokens.get("producto");
  vi.mocked(revalidateTag).mockClear();
});

function post({
  dataset = "programs", phase = "preview", csv = programCsv, proof, origin = "https://cms.example.test", site,
}: { dataset?: string; phase?: string; csv?: string; proof?: string; origin?: string; site?: string } = {}) {
  const body = new FormData();
  body.set("dataset", dataset);
  body.set("phase", phase);
  body.set("file", new File([csv], "ejemplo.csv", { type: "text/csv" }));
  if (proof) body.set("proof", proof);
  const headers = new Headers({ origin });
  if (site) headers.set("sec-fetch-site", site);
  return POST(new Request(url, { method: "POST", body, headers }));
}

test.each(["marketing", "reservas", "ventas", "restricted", "inactive", "anonymous"] as const)("denies %s on both datasets and phases", async (role) => {
  cookie.token = role === "anonymous" ? undefined : tokens.get(role);
  for (const dataset of ["departures", "programs"]) {
    for (const phase of ["preview", "confirm"]) {
      const response = await post({ dataset, phase });
      const unauthenticated = role === "anonymous" || role === "inactive";
      expect(response.status).toBe(unauthenticated ? 401 : 403);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toMatchObject({ error: { code: unauthenticated ? "UNAUTHENTICATED" : "FORBIDDEN" } });
    }
  }
});

test("rejects multipart uploads from a different origin or a same-site sibling", async () => {
  expect((await post({ origin: "https://other.example.test", site: "same-site" })).status).toBe(403);
  expect((await post({ origin: "https://other.test", site: "cross-site" })).status).toBe(403);
});

test("enforces the upload byte limit and returns recoverable file/header errors", async () => {
  expect((await post({ csv: "x".repeat(1024 * 1024 + 1) })).status).toBe(413);
  const response = await post({ csv: "extra;columna\n1;2" });
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: "INVALID_HEADER", line: 1, message: expect.any(String) } });
});

test("021 R6: a retired category header is actionable before any confirmation proof", async () => {
  const response = await post({ csv: "mtpe;titulo;dias;noches;destino;categoria\n211021010;Valle Ámbar;2;1;;\n" });
  expect(response.status).toBe(400);
  const body = await response.json();
  expect(body).toMatchObject({ error: { code: "INVALID_HEADER", line: 1, message: expect.stringMatching(/categoria.*plantilla/i) } });
  expect(body).not.toHaveProperty("data");
});

test("invalid rows describe the correction and cannot be confirmed", async () => {
  const csv = "mtpe;titulo;dias;noches;destino\n211021002;;0;1;\n";
  const response = await post({ csv });
  expect(response.status).toBe(200);
  const payload = await response.json();
  expect(payload.data).toMatchObject({
    counts: { error: 1 }, proof: null, message: "Corrige el CSV y vuelve a previsualizar",
    rows: [{ line: 2, action: "error", errors: expect.arrayContaining(["titulo", "dias"].map((column) => ({ column, message: expect.any(String) }))) }],
  });
  expect((await post({ csv, phase: "confirm" })).status).toBe(409);
});

test("an administrator can preview without writing and confirm only the same file and actor", async () => {
  cookie.token = tokens.get("administrador");
  const response = await post();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const { data } = await response.json();
  expect(data).toMatchObject({ counts: { create: 1 }, proof: expect.any(String) });
  expect(await getDb().select().from(programs).where(eq(programs.mtpeCode, 211021000))).toEqual([]);

  const tampered = (data.proof[0] === "A" ? "B" : "A") + data.proof.slice(1);
  for (const altered of [{ proof: tampered }, { csv: programCsv.replace("Perú", "Chile") }, { dataset: "departures" }]) {
    const denied = await post({ phase: "confirm", proof: data.proof, ...altered });
    expect(denied.status).toBe(409);
    expect(await denied.json()).toMatchObject({ error: { code: "INVALID_PREVIEW", message: expect.stringMatching(/previsualizar/i) } });
  }
  cookie.token = tokens.get("producto");
  expect((await post({ phase: "confirm", proof: data.proof })).status).toBe(409);
  cookie.token = tokens.get("administrador");

  const committed = await post({ phase: "confirm", proof: data.proof });
  expect(committed.status).toBe(200);
  expect(await committed.json()).toMatchObject({ data: { rows: [{ action: "create", href: expect.stringMatching(/^\/admin\/programas\//) }] } });
  expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  expect((await post({ phase: "confirm", proof: data.proof })).status).toBe(409);
});

test("expires a preview before commit and only invalidates the cache after a successful published edit", async () => {
  const csv = "salida_id;version;mtpe;fecha_salida;precio_doble;precio_anterior;cupo_inicial;mostrar_cupo;dias_antes_retiro;condicion_precio\n"
    + `${publishedId};1;211021001;17/03/2030;1500,25;;;;;\n`;
  const { data } = await (await post({ dataset: "departures", csv })).json();
  expect(data.counts.publishedUpdates).toBe(1);
  vi.spyOn(Date, "now").mockReturnValue(Date.now() + 15 * 60 * 1000);
  try {
    const expired = await post({ dataset: "departures", csv, phase: "confirm", proof: data.proof });
    expect(expired.status).toBe(409);
    expect(await expired.json()).toMatchObject({ error: { code: "INVALID_PREVIEW" } });
  } finally {
    vi.mocked(Date.now).mockRestore();
  }
  expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  const confirm = await post({ dataset: "departures", csv, phase: "confirm", proof: data.proof });
  expect(confirm.status).toBe(200);
  expect(revalidateTag).toHaveBeenCalledExactlyOnceWith("public-catalog", { expire: 0 });
  expect(await getDb().select().from(departures).where(eq(departures.id, publishedId))).toMatchObject([{ priceDouble: "1500.25" }]);
});
