import { asc, eq } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../../db/client";
import * as t from "../../../db/schema";
import { registerTestSchema } from "../../../db/test-schema";
import { PERMISSIONS } from "../../../lib/content/permissions";
import type { WordPreview } from "../../../lib/imports/word";
import { createProgramFromWordAction, prepareWordBlocksAction, saveVisualResourceAction, saveWordProgramGroupAction, updateProgram } from "./actions";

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
  ["bloque desconocido", { supplements: rates }],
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
