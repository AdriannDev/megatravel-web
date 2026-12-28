import { asc, eq, sql } from "drizzle-orm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { DetailSections } from "../../../components/programs/program-detail-sections";
import { getDb } from "../../../db/client";
import * as t from "../../../db/schema";
import { registerTestSchema } from "../../../db/test-schema";
import { updateDeparture } from "../../../lib/content/departures";
import { listPrograms } from "../../../lib/content/editor";
import { getPublishedProgramJson } from "../../../lib/content/export";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { indexProgram } from "../../../lib/content/public-catalog";
import { projectProgramDocument } from "../../../lib/documents/program";
import type { WordPreview } from "../../../lib/imports/word";
import {
  createProgramFromWordAction, prepareWordBlocksAction, saveBlockAction, saveVisualResourceAction,
  saveWordDeparturesAction, saveWordProgramGroupAction, setProgramState, updateProgram,
} from "./actions";

registerTestSchema();

const findSession = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../../../lib/auth/session")>("../../../lib/auth/session");
  return { cookies: () => Promise.resolve(new Map([[SESSION_COOKIE, { value: "word-editor" }]])) };
});
vi.mock(import("../../../lib/auth/session"), async (real) => ({ ...(await real()), validateSessionToken: findSession }));

const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"M".repeat(21)}A$${"M".repeat(42)}A`;
const MISSING_ID = "00000000-0000-4000-8000-000000000011";
let productId: string;
let marketingId: string;
let code = 62000;
const newFields = () => ({ mtpeCode: ++code, title: "Circuito Word", days: 5, nights: 4 });
const included = [{ kind: "incluye", body: "Vuelo" }] satisfies WordPreview["blocks"]["includes"]["data"];
const itinerary = [{ day: 1, title: "Llegada", body: "Traslado." }];
const rates = [{ label: "Doble", amount: 1234.5 }];
const db = () => getDb();

beforeAll(async () => {
  const [product, marketing] = await db().insert(t.users).values([
    { email: "word-producto@fixture.test", passwordHash: HASH, role: "producto" },
    { email: "word-marketing@fixture.test", passwordHash: HASH, role: "marketing" },
  ]).returning({ id: t.users.id });
  productId = product.id;
  marketingId = marketing.id;
  await db().update(t.settings).set({ defaultConditions: ["Condición predeterminada"], defaultHotelNotes: ["Nota predeterminada"] });
});

beforeEach(() => findSession.mockResolvedValue({ userId: productId, role: "producto" }));

const auditFor = (id: string) => db().select({ action: t.cmsAuditEvents.action, actor: t.cmsAuditEvents.actor })
  .from(t.cmsAuditEvents).where(eq(t.cmsAuditEvents.entityId, id));
const listsFor = (id: string) => db().select({ kind: t.programListItems.kind, body: t.programListItems.body })
  .from(t.programListItems).where(eq(t.programListItems.programId, id)).orderBy(asc(t.programListItems.kind), asc(t.programListItems.position));
const byCode = (mtpeCode: number) => db().select().from(t.programs).where(eq(t.programs.mtpeCode, mtpeCode));

test("R2: block 4 changes use the existing program editing permission", async () => {
  const [{ id }] = await db().insert(t.programs).values(newFields()).returning({ id: t.programs.id });
  findSession.mockResolvedValueOnce({ userId: marketingId, role: "marketing" });
  expect(await saveVisualResourceAction(id, 1, { mode: "hidden" })).toEqual({ error: "forbidden" });
  expect(await saveVisualResourceAction(id, 1, { mode: "hidden", url: "https://youtu.be/abc" })).toEqual({ error: "validation" });
  expect(await saveVisualResourceAction(id, 1, { mode: "link", url: "https://vm.tiktok.com/Z123/" })).toEqual({ error: "full_link_required" });
  const embedUrl = "https://www.tiktok.com/@agencia/video/7301";
  expect(await saveVisualResourceAction(id, 1, { mode: "link", url: embedUrl })).toEqual({ version: 2, embedUrl });
  expect(await saveVisualResourceAction(id, 1, { mode: "hidden" })).toEqual({ error: "conflict" });
  expect(await auditFor(id)).toEqual([{ action: "cambio", actor: productId }]);
});

test("R2: unrelated program updates retain the legacy URL, even if the old form sends it back", async () => {
  const embedUrl = "https://legacy.test/video";
  const [{ id, mtpeCode }] = await db().insert(t.programs).values({ ...newFields(), embedUrl }).returning();
  expect(await updateProgram(id, 1, { title: "Nuevo título" })).toEqual({ version: 2 });
  expect(await updateProgram(id, 2, { days: 9, embedUrl })).toEqual({ version: 3 });
  expect(await updateProgram(id, 3, { embedUrl: "https://fb.watch/abc" })).toEqual({ error: "validation" });
  expect(await updateProgram(id, 3, { embedUrl: "<iframe></iframe>" })).toEqual({ error: "validation" });
  expect(await byCode(mtpeCode)).toMatchObject([{ version: 3, embedUrl, title: "Nuevo Título", days: 9 }]);
});

test("crea el borrador completo con una sola auditoría y conserva las plantillas del alta", async () => {
  const [{ id: countryId }] = await db().insert(t.countries).values({ name: "País de prueba Word" }).returning({ id: t.countries.id });
  const [{ id: airlineId }] = await db().insert(t.airlines).values({ name: "Aerolínea de prueba Word" }).returning({ id: t.airlines.id });
  const fields = newFields();
  const selection = {
    general: { title: "Título del Word", cities: ["Lima"], countryIds: [countryId], airlineIds: [airlineId], airRoute: "LIM-MAD",
      destination: "  Valle Ámbar  ", flightLabel: "Vuelo no incluido" },
    includes: included, excludes: [{ kind: "no_incluye", body: "Propinas" }], itinerary, rates,
    hotels: [{ country: "Perú", city: "Lima", hotel: "Hotel de prueba", hotelCategory: "4*", countryId }],
  };
  const result = await createProgramFromWordAction(fields, selection);
  expect(result).toEqual({ id: expect.any(String), mtpeCode: fields.mtpeCode, version: 1 });
  if (!("id" in result)) throw new Error("Falta el borrador");
  const { id } = result;
  expect(await byCode(fields.mtpeCode)).toMatchObject([{ ...fields, state: "borrador", cities: ["Lima"], airRoute: "LIM-MAD",
    destination: "Valle Ámbar", flightLabelTyped: "Vuelo no incluido", hotelNotes: ["Nota predeterminada"] }]);
  expect(await listsFor(id)).toEqual(expect.arrayContaining([
    ...included, ...selection.excludes, { kind: "condicion", body: "Condición predeterminada" },
  ]));
  expect(await db().select().from(t.programRates).where(eq(t.programRates.programId, id))).toMatchObject([{ label: "Doble", amount: "1234.50" }]);
  expect(await db().select().from(t.programHotels).where(eq(t.programHotels.programId, id))).toMatchObject([{ hotel: "Hotel de prueba" }]);
  expect(await db().select().from(t.itineraryDays).where(eq(t.itineraryDays.programId, id))).toMatchObject(itinerary);
  expect(await db().select().from(t.programCountries).where(eq(t.programCountries.programId, id))).toMatchObject([{ targetId: countryId }]);
  expect(await db().select().from(t.programAirlines).where(eq(t.programAirlines.programId, id))).toMatchObject([{ targetId: airlineId }]);
  expect(await auditFor(id)).toEqual([{ action: "alta", actor: productId }]);
});

test("usa los campos revisados del Word y devuelve el error habitual ante un MTPE duplicado", async () => {
  const fields = newFields();
  const selection = { general: fields, itinerary };
  const result = await createProgramFromWordAction({}, selection);
  expect(result).toEqual({ id: expect.any(String), mtpeCode: fields.mtpeCode, version: 1 });
  expect(await createProgramFromWordAction({}, selection)).toEqual({ error: "DUPLICATE_CODE" });
  if (!("id" in result)) throw new Error("Falta el borrador");
  expect(await auditFor(result.id)).toHaveLength(1);
});

test.each([
  ["sin selección", {}],
  ["lista vacía", { includes: [] }],
  ["contenido en blanco", { includes: [{ kind: "incluye", body: " " }] }],
  ["bloque desconocido", { unknownBlock: rates }],
  ["tipo de lista ajeno", { includes: [{ kind: "condicion", body: "Intrusión" }] }],
  ["clave de campo ajena", { general: { title: "Válido", useGlobalConditions: false } }],
  ["referencia de catálogo inválida", { general: { countryIds: ["invalid"] } }],
  ["columna de tarifa ajena", { rates: [{ ...rates[0], currency: "PEN" }] }],
  ["día de itinerario duplicado", { itinerary: [...itinerary, ...itinerary] }],
])("rechaza una selección manipulada o inaplicable (%s)", async (_label, selection) => {
  const fields = newFields();
  expect(await createProgramFromWordAction(fields, selection)).toEqual({ error: "validation" });
  expect(await byCode(fields.mtpeCode)).toEqual([]);
});

test("un campo obligatorio vacío nunca se rellena silenciosamente al guardar", async () => {
  const fields = newFields();
  expect(await createProgramFromWordAction({ ...fields, title: " " }, { general: fields })).toEqual({ error: "validation" });
  expect(await byCode(fields.mtpeCode)).toEqual([]);
});

test("un fallo de referencia posterior revierte el alta, sus filas y la auditoría", async () => {
  const fields = newFields();
  const before = await db().$count(t.cmsAuditEvents);
  const itineraryCount = await db().$count(t.itineraryDays);
  expect(await createProgramFromWordAction(fields, { itinerary, general: { countryIds: [MISSING_ID] } })).toEqual({ error: "validation" });
  expect(await byCode(fields.mtpeCode)).toEqual([]);
  expect(await db().$count(t.itineraryDays)).toBe(itineraryCount);
  expect(await db().$count(t.cmsAuditEvents)).toBe(before);
});

test("la aplicación local conserva los cambios de otros tipos de lista y omite los campos informativos", async () => {
  const currentLists = [
    { kind: "incluye", body: "Anterior" }, { kind: "no_incluye", body: "  Borrador local  " },
    { kind: "condicion", body: "Condición" }, { kind: "requisito", body: "" },
  ];
  const before = await db().$count(t.cmsAuditEvents);
  const result = await prepareWordBlocksAction({ general: { mtpeCode: 62000, recorrido: "Lima", title: "Título" }, includes: included, rates }, currentLists);
  expect(result).toEqual({ mtpeCode: 62000, general: { title: "Título" }, groups: {
    lists: [...included, ...currentLists.slice(1)], rates,
  } });
  expect(await db().$count(t.cmsAuditEvents)).toBe(before);
  expect(await prepareWordBlocksAction({ general: { mtpeCode: 62000, recorrido: "Lima" } }, currentLists)).toEqual({ error: "validation" });
});

test("deniega a Marketing, incluso llamando directamente a las acciones", async () => {
  findSession.mockResolvedValue({ userId: marketingId, role: "marketing" });
  expect(await createProgramFromWordAction(newFields(), { itinerary })).toEqual({ error: "forbidden" });
  expect(await prepareWordBlocksAction({ itinerary })).toEqual({ error: "forbidden" });
  expect(await saveWordProgramGroupAction(MISSING_ID, 1, "itinerary", itinerary)).toEqual({ error: "forbidden" });
});

test("vuelve a verificar rates.write aunque la sesión pueda escribir programas", async () => {
  const permission = vi.spyOn(PERMISSIONS["rates.write"], "includes").mockReturnValue(false);
  try {
    expect(await createProgramFromWordAction(newFields(), { rates })).toEqual({ error: "forbidden" });
    expect(await prepareWordBlocksAction({ rates })).toEqual({ error: "forbidden" });
    expect(await saveWordProgramGroupAction(MISSING_ID, 1, "rates", rates)).toEqual({ error: "forbidden" });
  } finally {
    permission.mockRestore();
  }
});

test("en una ficha publicada exige confirmación real, conserva su estado y usa versiones y auditoría normales", async () => {
  const fields = newFields();
  const [{ id }] = await db().insert(t.programs).values({ ...fields, state: "publicado", useGlobalConditions: false }).returning({ id: t.programs.id });
  const changes = { title: "Nuevo título" };
  expect(await saveWordProgramGroupAction(id, 1, "itinerary", itinerary)).toEqual({ error: "confirmation_required" });
  expect(await saveWordProgramGroupAction(id, 1, "general", changes)).toEqual({ error: "confirmation_required" });
  expect(await saveWordProgramGroupAction(id, 1, "general", changes, "true")).toEqual({ error: "validation" });
  expect(await auditFor(id)).toEqual([]);
  expect(await saveWordProgramGroupAction(id, 1, "general", changes, true)).toEqual({ version: 2 });
  expect(await saveWordProgramGroupAction(id, 1, "itinerary", itinerary, true)).toEqual({ error: "conflict" });
  expect(await saveWordProgramGroupAction(id, 2, "itinerary", itinerary, true)).toEqual({ version: 3 });
  expect(await byCode(fields.mtpeCode)).toMatchObject([{ state: "publicado", version: 3, useGlobalConditions: false, title: "Nuevo Título" }]);
  expect(await auditFor(id)).toEqual([{ action: "cambio", actor: productId }, { action: "cambio", actor: productId }]);
});

test("el grupo de listas guarda la selección y los cambios ajenos sin tocar la herencia", async () => {
  const fields = newFields();
  const [{ id }] = await db().insert(t.programs).values({ ...fields, useGlobalConditions: false }).returning({ id: t.programs.id });
  const currentLists = [{ kind: "condicion", body: "Local" }, { kind: "no_incluye", body: "Borrador sin guardar" }];
  const prepared = await prepareWordBlocksAction({ includes: included }, currentLists);
  if ("error" in prepared) throw new Error("Falta la selección");
  expect(await saveWordProgramGroupAction(id, 1, "lists", prepared.groups.lists)).toEqual({ version: 2 });
  expect(await listsFor(id)).toEqual(expect.arrayContaining([...currentLists, ...included]));
  expect(await byCode(fields.mtpeCode)).toMatchObject([{ useGlobalConditions: false, state: "borrador" }]);
  expect(await auditFor(id)).toEqual([{ action: "cambio", actor: productId }]);
});

const supplements = [{ label: "Suplemento de prueba", amount: 43.25 }];
const notes = [{ kind: "tarifa", body: "Nota revisada" }];
const tours = [{ name: "Circuito de prueba", body: "A pie", amount: 29 }, { name: "Circuito de prueba", body: "En bici", amount: 53 }];
const departures = [{ date: "2031-06-17", priceDouble: 701.25, quota: 8 }, { date: "2031-07-12", priceDouble: 820, quota: 0 }];
const conditions = [{ kind: "requisito", body: "Presentar identificación" }, { kind: "condicion", body: "Pago en dos cuotas" }];
const hotels = [{ country: "", city: "Villa Prisma", hotel: "Posada del Arco", hotelCategory: "3 estrellas" }];

test("023: guarda los bloques nuevos y conserva la plantilla de la nota sin seleccionar", async () => {
  await db().update(t.settings).set({ defaultSupplementNotes: ["Nota de suplementos de plantilla"] });
  const result = await createProgramFromWordAction(newFields(), {
    general: { origin: "Villa Prisma" }, includes: included, itinerary, rates, hotels, supplements, notes, tours, departures, conditions,
  });
  expect(result).toMatchObject({ departures: { created: 2, skipped: [] } });
  if ("error" in result) throw new Error(result.error);
  const { id, mtpeCode } = result;
  expect(await byCode(mtpeCode)).toMatchObject([{ origin: "Villa Prisma", rateNotes: ["Nota revisada"],
    supplementNotes: ["Nota de suplementos de plantilla"], useGlobalConditions: true }]);
  expect(await listsFor(id)).toEqual(expect.arrayContaining([...included, ...conditions]));
  expect(await listsFor(id)).toHaveLength(3);
  expect(await db().select().from(t.supplements).where(eq(t.supplements.programId, id))).toMatchObject([{ label: supplements[0].label, amount: "43.25" }]);
  expect(await db().select().from(t.optionalTours).where(eq(t.optionalTours.programId, id)).orderBy(t.optionalTours.position))
    .toMatchObject([{ ...tours[0], amount: "29.00" }, { ...tours[1], amount: "53.00" }]);
  expect(await db().$count(t.tourCatalog, eq(t.tourCatalog.name, tours[0].name))).toBe(0);
  const rows = await db().select().from(t.departures).where(eq(t.departures.programId, id)).orderBy(t.departures.date);
  expect(rows).toMatchObject(departures.map(({ date, priceDouble, quota }) => ({ date, priceDouble: priceDouble.toFixed(2),
    state: "borrador", quota, quotaVisible: true, retirementLeadDays: 30, priority: null, lastSeats: false })));
  for (const [index, { quota }] of departures.entries()) {
    const { id: departureId } = rows[index];
    expect(await db().select().from(t.departureOperations).where(eq(t.departureOperations.departureId, departureId)))
      .toMatchObject([{ initialQuota: quota, type: "bloqueo", opState: "abierta", createdBy: productId }]);
    expect(await db().select().from(t.quotaHistory).where(eq(t.quotaHistory.departureId, departureId)))
      .toMatchObject([{ oldQuota: null, newQuota: quota, source: "manual", actor: productId }]);
  }
  expect(await auditFor(rows[0].id)).toEqual([{ action: "alta", actor: productId }]);

  expect((await listPrograms()).find((program) => program.id === id)?.completeness.sections.tables).toBe("partial");
  expect(await saveBlockAction(id, 1, "hotels", hotels)).toEqual({ version: 2 });
  expect(await setProgramState(id, "publicado", "Prueba de publicación")).toEqual({ version: 3 });
  const published = await getPublishedProgramJson(mtpeCode);
  expect(published).toMatchObject({ hotels: [{ country: "", city: "Villa Prisma", hotel: "Posada del Arco", category: "3 estrellas" }],
    departures: [], requirements: [conditions[0].body], conditions: ["Condición predeterminada"] });
  if (!published) throw new Error("Falta la ficha publicada");
  const html = renderToStaticMarkup(createElement(DetailSections, {
    program: published, tours: [], passengerPhotos: [], relatedPrograms: [], conditions: null,
  }));
  expect(html).toContain("Posada del Arco");
  expect(html).not.toMatch(/scope="col"[^>]*>País<|· <\/span>/);
  expect(indexProgram(published).words).not.toContain("posada");
  const document = projectProgramDocument(published, "word");
  expect(document.blocks).toContainEqual(expect.objectContaining({
    role: "table",
    headers: ["Ciudad", "Hotel", "Categoría"],
    rows: [["Villa Prisma", "Posada del Arco", "3 estrellas"]],
  }));
  expect(projectProgramDocument(published, "pdf")).toEqual(document);
});

test("023: guarda un grupo editado por vez y solo sustituye los tipos seleccionados", async () => {
  const fields = newFields();
  const [{ id }] = await db().insert(t.programs).values({ ...fields, state: "publicado", useGlobalConditions: false,
    rateNotes: ["Nota anterior"], supplementNotes: ["Suplementos propios"] }).returning({ id: t.programs.id });
  const current = [{ kind: "requisito", body: "Anterior" }, { kind: "condicion", body: "Local" }, { kind: "no_incluye", body: "Conservar" }];
  const prepared = await prepareWordBlocksAction({ includes: included, conditions: conditions.slice(0, 1), notes, tours, supplements }, current);
  expect(prepared).toMatchObject({ groups: { lists: [...included, conditions[0], ...current.slice(1)], tours, supplements },
    notes: { rateNotes: ["Nota revisada"] } });
  if ("error" in prepared) throw new Error(prepared.error);
  expect(await saveWordProgramGroupAction(id, 1, "lists", prepared.groups.lists)).toEqual({ error: "confirmation_required" });
  expect(await saveWordProgramGroupAction(id, 1, "lists", prepared.groups.lists, true)).toEqual({ version: 2 });
  expect(await saveWordProgramGroupAction(id, 2, "rateNotes", ["Nota revisada"], true)).toEqual({ version: 3 });
  expect(await saveWordProgramGroupAction(id, 3, "supplements", supplements, true)).toEqual({ version: 4 });
  expect(await saveWordProgramGroupAction(id, 4, "tours", tours, true)).toEqual({ version: 5 });
  expect(await saveWordProgramGroupAction(id, 5, "tours", [{ ...tours[0], addToCatalog: true }], true)).toEqual({ error: "validation" });
  expect(await byCode(fields.mtpeCode)).toMatchObject([{ rateNotes: ["Nota revisada"], supplementNotes: ["Suplementos propios"], useGlobalConditions: false }]);
  expect(await getPublishedProgramJson(fields.mtpeCode)).toMatchObject({ requirements: [conditions[0].body], conditions: ["Local"] });
  expect(await prepareWordBlocksAction({ includes: included, excludes: [{ kind: "no_incluye", body: "Traslado" }], conditions }, current))
    .toMatchObject({ groups: { lists: [...included, { kind: "no_incluye", body: "Traslado" }, ...conditions] } });
});

test("023: omite fechas existentes en cualquier estado y vuelve a comprobar la versión", async () => {
  const [{ id }] = await db().insert(t.programs).values({ ...newFields(), state: "publicado" }).returning({ id: t.programs.id });
  const [existing] = await db().insert(t.departures).values({ programId: id, date: departures[0].date,
    state: "retirado", quotaVisible: false, quota: 3, priceDouble: "652.00" }).returning();
  await db().insert(t.departureOperations).values({ departureId: existing.id, initialQuota: 3, type: "bloqueo", opState: "abierta" });
  await db().insert(t.quotaHistory).values({ departureId: existing.id, newQuota: 3, source: "manual", actor: productId });
  const imported = [departures[0], { ...departures[1], quota: 9999 }];
  const prepared = await prepareWordBlocksAction({ departures: imported });
  expect(prepared).toMatchObject({ departures: imported });
  expect(await saveWordDeparturesAction(id, 2, imported)).toEqual({ error: "conflict" });
  expect(await saveWordDeparturesAction(id, 1, imported)).toEqual({ version: 2, created: 1,
    skipped: [{ date: departures[0].date, priceDiffers: true }] });
  expect(await saveWordDeparturesAction(id, 2, imported)).toEqual({ version: 2, created: 0,
    skipped: [{ date: departures[0].date, priceDiffers: true }, { date: departures[1].date, priceDiffers: false }] });
  expect(await db().select().from(t.departures).where(eq(t.departures.id, existing.id))).toEqual([existing]);
  expect(await auditFor(existing.id)).toEqual([]);
  const [, added] = await db().select().from(t.departures).where(eq(t.departures.programId, id)).orderBy(t.departures.date);
  expect(added).toMatchObject({ date: "2031-07-12", quota: 9999 });
  for (const [departureId, quota] of [[existing.id, 3], [added.id, 9999]] as const) {
    expect(await db().select().from(t.departureOperations).where(eq(t.departureOperations.departureId, departureId)))
      .toMatchObject([{ initialQuota: quota }]);
    expect(await db().select().from(t.quotaHistory).where(eq(t.quotaHistory.departureId, departureId)))
      .toMatchObject([{ oldQuota: null, newQuota: quota, source: "manual" }]);
  }

  const next = [{ date: "2031-08-20", priceDouble: 900, quota: 4 }];
  const competing = await Promise.all([saveWordDeparturesAction(id, 2, next), saveWordDeparturesAction(id, 2, next)]);
  expect(competing).toEqual(expect.arrayContaining([{ version: 3, created: 1, skipped: [] }, { error: "conflict" }]));
});

test("023 R9: waits for a manual date edit before deciding which departures to insert", async () => {
  const [{ id }] = await db().insert(t.programs).values(newFields()).returning({ id: t.programs.id });
  const [{ id: departureId }] = await db().insert(t.departures).values({
    programId: id, date: "2031-06-16", quota: 2, quotaVisible: true, priceDouble: "650.00",
  }).returning({ id: t.departures.id });
  const target = departures[0];
  const edited = Promise.withResolvers<number>();
  const commit = Promise.withResolvers<void>();
  const manualEdit = db().transaction(async (tx) => {
    expect(await updateDeparture(departureId, 1, { date: target.date }, productId, tx)).toEqual({ version: 2 });
    const { rows: [{ pid }] } = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);
    edited.resolve(pid);
    await commit.promise;
  });
  void manualEdit.catch(edited.reject);

  const writer = await edited.promise;
  let finished = false;
  const apply = saveWordDeparturesAction(id, 1, [target]).finally(() => { finished = true; });
  try {
    await vi.waitFor(async () => {
      if (finished) return;
      const waiting = await db().execute(sql`select 1 from pg_stat_activity where ${writer} = any(pg_blocking_pids(pid))`);
      expect(finished || waiting.rows.length > 0).toBe(true);
    }, { timeout: 15_000, interval: 100 });
  } finally {
    commit.resolve();
    await manualEdit;
  }

  const result = await apply;
  expect(await db().select({ id: t.departures.id, date: t.departures.date, priceDouble: t.departures.priceDouble })
    .from(t.departures).where(eq(t.departures.programId, id)))
    .toEqual([{ id: departureId, date: target.date, priceDouble: "650.00" }]);
  expect(result).toEqual({ version: 1, created: 0, skipped: [{ date: target.date, priceDiffers: true }] });
});

test("023: vuelve a comprobar los permisos con selecciones y guardados directos", async () => {
  const denyRates = vi.spyOn(PERMISSIONS["rates.write"], "includes").mockReturnValue(false);
  const denyDepartures = vi.spyOn(PERMISSIONS["departures.write"], "includes").mockReturnValue(false);
  try {
    for (const selection of [{ supplements }, { notes }, { hotels }, { departures }]) {
      expect(await prepareWordBlocksAction(selection)).toEqual({ error: "forbidden" });
      expect(await createProgramFromWordAction(newFields(), selection)).toEqual({ error: "forbidden" });
    }
    expect(await saveWordProgramGroupAction(MISSING_ID, 1, "supplements", supplements)).toEqual({ error: "forbidden" });
    expect(await saveWordProgramGroupAction(MISSING_ID, 1, "supplementNotes", ["Nota"])).toEqual({ error: "forbidden" });
    expect(await saveWordProgramGroupAction(MISSING_ID, 1, "general", { rateNotes: ["Nota"] })).toEqual({ error: "forbidden" });
    expect(await saveWordDeparturesAction(MISSING_ID, 1, departures)).toEqual({ error: "forbidden" });
  } finally {
    denyRates.mockRestore();
    denyDepartures.mockRestore();
  }
  expect(await prepareWordBlocksAction({ tours: [{ ...tours[0], city: "Villa Prisma" }] })).toEqual({ error: "validation" });
  expect(await createProgramFromWordAction(newFields(), { notes: [{ ...notes[0], hidden: true }] })).toEqual({ error: "validation" });
});

test("Word rejects missing, non-integer and out-of-range quotas before writing either program", async () => {
  const [{ id }] = await db().insert(t.programs).values(newFields()).returning({ id: t.programs.id });
  const fields = newFields();
  const expected = { error: "validation" };
  const { date, priceDouble } = departures[0];
  const invalid = [[{ date, priceDouble }], ...[-1, 10_000, 1.5, "4", null]
    .map((quota) => [departures[1], { date, priceDouble, quota }])];
  for (const input of invalid) {
    expect(await prepareWordBlocksAction({ departures: input })).toEqual(expected);
    expect(await createProgramFromWordAction(fields, { departures: input })).toEqual(expected);
    expect(await saveWordDeparturesAction(id, 1, input)).toEqual(expected);
  }
  expect(await byCode(fields.mtpeCode)).toEqual([]);
  expect(await db().$count(t.departures, eq(t.departures.programId, id))).toBe(0);
  expect(await db().select({ version: t.programs.version }).from(t.programs).where(eq(t.programs.id, id))).toEqual([{ version: 1 }]);
});
