import { randomUUID } from "node:crypto";
import { and, asc, eq, sql } from "drizzle-orm";
import { beforeAll, expect, test } from "vitest";
import { getDb } from "../../db/client";
import { categories, cmsAuditEvents, departureOperations, departures, programs, quotaHistory, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { encodeCsv, parseCsv } from "../imports/csv";
import { createDeparture, type NewDeparture, updateDeparture } from "./departures";
import { commitCsvImport, previewCsvImport } from "./import-csv";

registerTestSchema();

const db = () => getDb();
const nonce = randomUUID();
const base = 211_011_000;
const date = "2030-03-15";
const manual: NewDeparture = { date, quota: 7, quotaVisible: true, priceDouble: "899.25" };
let actor: string;
let programId: string;
let categoryId: string;

beforeAll(async () => {
  const [user] = await db().insert(users).values({ email: `csv-${nonce}@example.test`, role: "producto", passwordHash: `$argon2id$v=19$m=19456,t=2,p=1$${"Q".repeat(21)}A$${"Q".repeat(42)}A` }).returning();
  actor = user.id;
  const [program] = await db().insert(programs).values({ mtpeCode: base, title: "Ejemplo CSV", days: 4, nights: 3 }).returning();
  programId = program.id;
  const [category] = await db().insert(categories).values({ name: "Categoría CSV" }).returning();
  categoryId = category.id;
});

function parsed(dataset: Parameters<typeof parseCsv>[0], csv: string) {
  const result = parseCsv(dataset, new TextEncoder().encode(csv));
  if ("error" in result) throw new Error(result.error.code);
  return result;
}

type DepartureCells = NonNullable<Parameters<typeof encodeCsv<"departures">>[1]>[number];
const departureCsv = (...rows: DepartureCells[]) => parsed("departures", encodeCsv("departures", rows.map((row) => ({
  mtpe: base, fecha_salida: date, precio_doble: 1300.35, mostrar_cupo: true, ...row,
}))));

async function createCurrent(input: Partial<NewDeparture> = {}) {
  const result = await createDeparture(programId, { ...manual, ...input }, actor);
  if ("error" in result) throw new Error(result.error);
  return result;
}

test("preview is read-only and creating zero and positive quotas records both Operations and history", async () => {
  const csv = departureCsv({ cupo_inicial: 0, fecha_salida: "15/01/2030" }, { cupo_inicial: 9, fecha_salida: "2030-01-16" });
  const before = await previewCsvImport(csv);
  expect(before).toMatchObject({ counts: { create: 2, update: 0, unchanged: 0, error: 0 }, rows: [
    { line: 2, action: "create", fields: { cupo_inicial: 0, fecha_salida: "2030-01-15", precio_doble: "1300.35" } },
    { line: 3, action: "create", fields: { cupo_inicial: 9 } },
  ] });
  const selected = () => db().select().from(departures).where(and(eq(departures.programId, programId), sql`${departures.date} < '2030-02-01'`)).orderBy(asc(departures.date));
  expect(await selected()).toEqual([]);
  expect(await db().select().from(cmsAuditEvents)).toEqual([]);
  const result = await commitCsvImport(csv, actor, before.fingerprint);
  expect(result).toMatchObject({ rows: [{ action: "create", id: expect.any(String), version: 1 }, { action: "create", id: expect.any(String), version: 1 }] });
  const [zero, nine] = await selected();
  expect([zero, nine]).toMatchObject([{ quota: 0, state: "borrador" }, { quota: 9, state: "borrador" }]);
  for (const row of [zero, nine]) {
    expect(await db().select().from(departureOperations).where(eq(departureOperations.departureId, row.id))).toMatchObject([{ initialQuota: row.quota, opState: "abierta" }]);
    expect(await db().select().from(quotaHistory).where(eq(quotaHistory.departureId, row.id))).toMatchObject([{ oldQuota: null, newQuota: row.quota, source: "manual", actor }]);
    expect(await db().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, row.id))).toMatchObject([{ action: "alta", actor }]);
  }
  expect(await commitCsvImport(csv, actor, before.fingerprint)).toMatchObject({ error: "conflict" });
  expect(await selected()).toHaveLength(2);
});

test("resolves duplicate keys, mandatory quota, invalid locales and unknown IDs as row findings", async () => {
  const csv = departureCsv(
    { fecha_salida: "2030-02-01" },
    { fecha_salida: "2030-02-01", cupo_inicial: 0 },
    { fecha_salida: "2030-02-02", cupo_inicial: 1, precio_doble: "S/ 1.200,00", mostrar_cupo: "maybe", dias_antes_retiro: 366 },
    { salida_id: randomUUID(), version: 1 },
  );
  const result = await previewCsvImport(csv);
  expect(result.rows).toMatchObject([
    { action: "error", errors: expect.arrayContaining([{ column: "cupo_inicial", message: expect.any(String) }]) },
    { action: "error", errors: expect.arrayContaining([{ column: "fecha_salida", message: expect.any(String) }]) },
    { action: "error", errors: expect.arrayContaining(["precio_doble", "mostrar_cupo", "dias_antes_retiro"].map((column) => ({ column, message: expect.any(String) }))) },
    { action: "error", errors: expect.arrayContaining([{ column: "salida_id", message: expect.any(String) }]) },
  ]);
  expect(await commitCsvImport(csv, actor, result.fingerprint)).toMatchObject({ error: "validation" });
});

test("manual additions can share a date while a CSV addition with that key is ambiguous", async () => {
  const input = { date: "2030-02-18" };
  await createCurrent(input);
  await createCurrent(input);
  expect(await previewCsvImport(departureCsv({ fecha_salida: input.date, cupo_inicial: 10 }))).toMatchObject({
    rows: [{ action: "error", errors: [{ column: "fecha_salida", message: expect.stringMatching(/ID|exporta/i) }] }],
  });
});

test("concurrent confirmation of a new departure creates one entity and one audit", async () => {
  const date = "2030-02-20";
  const csv = departureCsv({ fecha_salida: date, cupo_inicial: 4 });
  const { fingerprint } = await previewCsvImport(csv);
  const results = await Promise.all([commitCsvImport(csv, actor, fingerprint), commitCsvImport(csv, actor, fingerprint)]);
  expect(results).toEqual(expect.arrayContaining([
    { error: "conflict" }, expect.objectContaining({ counts: expect.objectContaining({ create: 1 }) }),
  ]));
  const saved = await db().select().from(departures).where(eq(departures.date, date));
  expect(saved).toMatchObject([{ quota: 4, version: 1 }]);
  expect(await db().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, saved[0].id))).toHaveLength(1);
  expect(await db().select().from(quotaHistory).where(eq(quotaHistory.departureId, saved[0].id))).toHaveLength(1);
});

test("editable export is unchanged, and a price edit preserves state and quota and audits only the edit", async () => {
  const current = await createCurrent({ pricePrevious: "1090.00", priceCondition: "='Condición" });
  await db().update(departures).set({ state: "publicado" }).where(eq(departures.id, current.id));
  const [stored] = await db().select().from(departures).where(eq(departures.id, current.id));
  const row = { salida_id: stored.id, version: stored.version, mtpe: base, fecha_salida: stored.date,
    precio_doble: Number(stored.priceDouble), precio_anterior: Number(stored.pricePrevious),
    mostrar_cupo: stored.quotaVisible, dias_antes_retiro: stored.retirementLeadDays, condicion_precio: stored.priceCondition };

  expect(await previewCsvImport(departureCsv(row))).toMatchObject({ rows: [{ action: "unchanged" }] });
  expect(await previewCsvImport(departureCsv({ ...row, cupo_inicial: 7 }))).toMatchObject({
    rows: [{ action: "error", errors: [{ column: "cupo_inicial", message: "Edita el cupo en Operaciones" }] }],
  });
  expect(await previewCsvImport(departureCsv({ ...row, fecha_salida: "2030-03-16" }))).toMatchObject({
    rows: [{ action: "error", errors: [{ column: "fecha_salida", message: expect.any(String) }] }],
  });
  const csv = departureCsv({ ...row, precio_doble: 749.5, precio_anterior: "NULO" });
  const preview = await previewCsvImport(csv);
  expect(preview).toMatchObject({ counts: { publishedUpdates: 1 }, rows: [{
    action: "update", version: 1, fields: { precio_doble: "749.50", precio_anterior: null },
    previous: { precio_doble: "899.25", precio_anterior: "1090.00" },
  }] });
  const results = await Promise.all([commitCsvImport(csv, actor, preview.fingerprint), commitCsvImport(csv, actor, preview.fingerprint)]);
  expect(results).toEqual(expect.arrayContaining([expect.objectContaining({ error: "conflict" }), expect.objectContaining({ publicChanged: true })]));
  expect(await db().select().from(departures).where(eq(departures.id, current.id))).toMatchObject([
    { priceDouble: "749.50", pricePrevious: null, version: 2, quota: 7, state: "publicado", quotaVisible: true, priceCondition: "='Condición" },
  ]);
  expect(await db().select().from(quotaHistory).where(eq(quotaHistory.departureId, current.id))).toHaveLength(1);
  expect(await db().select().from(cmsAuditEvents).where(and(eq(cmsAuditEvents.entityId, current.id), eq(cmsAuditEvents.action, "cambio")))).toHaveLength(1);
});

test("an intervening manual edit changes the fingerprint and confirms neither row", async () => {
  const current = await createCurrent({ date: "2030-04-05" });
  const csv = departureCsv({ salida_id: current.id, version: 1, fecha_salida: "2030-04-05" }, { fecha_salida: "2030-04-06", cupo_inicial: 5 });
  const preview = await previewCsvImport(csv);
  expect(await updateDeparture(current.id, 1, { priceDouble: "799.00" }, actor)).toEqual({ version: 2 });
  expect(await commitCsvImport(csv, actor, preview.fingerprint)).toMatchObject({ error: "conflict" });
  expect(await previewCsvImport(csv)).toMatchObject({ rows: [{ action: "error", errors: [{ column: "version", message: expect.any(String) }] }, { action: "create" }] });
  expect(await db().select().from(departures).where(eq(departures.date, "2030-04-06"))).toEqual([]);
});

test("CSV waits for an in-flight manual creation before deciding whether the date is available", async () => {
  const date = "2030-05-01";
  const csv = departureCsv({ fecha_salida: date, cupo_inicial: 3 });
  const preview = await previewCsvImport(csv);
  let importing: ReturnType<typeof commitCsvImport> | undefined;
  await db().transaction(async (tx) => {
    const manualResult = await createDeparture(programId, { ...manual, date }, actor, tx);
    expect(manualResult).toMatchObject({ id: expect.any(String) });
    importing = commitCsvImport(csv, actor, preview.fingerprint);
  });
  expect(await importing).toMatchObject({ error: "conflict" });
  expect(await db().select().from(departures).where(eq(departures.date, date))).toMatchObject([{ quota: 7 }]);
});

const programCsv = (...rows: NonNullable<Parameters<typeof encodeCsv<"programs">>[1]>) => parsed("programs", encodeCsv("programs", rows));

test("creates an audited base program with an optional catalog label and returns its editor link", async () => {
  const mtpe = base + 1;
  const csv = programCsv({ mtpe, titulo: "PERÚ   MÁGICO", dias: 2, noches: 1, categoria: "categoría csv" });
  const preview = await previewCsvImport(csv);
  expect(preview.rows).toMatchObject([{ fields: { titulo: "Perú Mágico" } }]);
  expect(await db().select().from(programs).where(eq(programs.mtpeCode, mtpe))).toEqual([]);
  const commit = await commitCsvImport(csv, actor, preview.fingerprint);
  const [saved] = await db().select().from(programs).where(eq(programs.mtpeCode, mtpe));
  expect(saved).toMatchObject({ title: "Perú Mágico", days: 2, nights: 1, state: "borrador", version: 1, categoryId });
  expect(commit).toMatchObject({ rows: [{ line: 2, action: "create", id: saved.id, state: "borrador", href: `/admin/programas/${saved.id}` }] });
  expect(await db().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, saved.id))).toMatchObject([{ action: "alta" }]);
  expect(await previewCsvImport(csv)).toMatchObject({ rows: [{ action: "error", href: `/admin/programas/${saved.id}`, errors: [{ column: "mtpe", message: expect.any(String) }] }] });
});

test("flags all duplicate program codes and labels without a unique match", async () => {
  await db().insert(categories).values({ name: "CATEGORÍA CSV" });
  const mtpe = base + 2;
  const result = await previewCsvImport(programCsv(
    { mtpe, titulo: "Primero", dias: 2, noches: 1, categoria: "Categoría CSV" },
    { mtpe, titulo: "Segundo", dias: 2, noches: 1, destino: "Desconocido" },
  ));
  expect(result).toMatchObject({ rows: [
    { action: "error", errors: expect.arrayContaining(["mtpe", "categoria"].map((column) => ({ column, message: expect.any(String) }))) },
    { action: "error", errors: expect.arrayContaining(["mtpe", "destino"].map((column) => ({ column, message: expect.any(String) }))) },
  ] });
});

test("changing the catalog match between preview and confirmation conflicts without creating a draft", async () => {
  const [category] = await db().insert(categories).values({ name: "Personalizado" }).returning();
  const mtpe = base + 5;
  const csv = programCsv({ mtpe, titulo: "Nacional", dias: 2, noches: 1, categoria: category.name });
  const preview = await previewCsvImport(csv);
  expect(preview.counts.create).toBe(1);
  await db().update(categories).set({ name: "Personalizado anterior" }).where(eq(categories.id, category.id));
  await db().insert(categories).values({ name: "Personalizado" });
  expect(await commitCsvImport(csv, actor, preview.fingerprint)).toEqual({ error: "conflict" });
  expect(await db().select().from(programs).where(eq(programs.mtpeCode, mtpe))).toEqual([]);
});

test("a constraint failure on a later program row rolls back the first row and its audit", async () => {
  const first = base + 3;
  const second = base + 4;
  const csv = programCsv({ mtpe: first, titulo: "Primero", dias: 3, noches: 2 }, { mtpe: second, titulo: "Segundo", dias: 4, noches: 3 });
  const preview = await previewCsvImport(csv);
  const auditBefore = await db().select({ id: cmsAuditEvents.id }).from(cmsAuditEvents);
  // Only this suite's isolated schema has the constraint.
  await db().execute(sql`ALTER TABLE ${programs} ADD CHECK (title <> 'Segundo')`);
  await expect(commitCsvImport(csv, actor, preview.fingerprint)).rejects.toThrow();
  expect(await db().select().from(programs).where(sql`${programs.mtpeCode} IN (${first}, ${second})`)).toEqual([]);
  expect(await db().select({ id: cmsAuditEvents.id }).from(cmsAuditEvents)).toEqual(auditBefore);
});
