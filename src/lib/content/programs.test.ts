import { eq, sql } from "drizzle-orm";
import { NodePgSession } from "drizzle-orm/node-postgres";
import { updateTag } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { createProgram, restoreProgramTemplateAction, setProgramState, updateProgram } from "../../app/admin/programas/actions";
import { updateContentSettingsAction } from "../../app/admin/catalogos/actions";
import { programQuoteUrl } from "../../components/programs/detail";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import { cruiseLines, programListItems, programs, settings, stateChanges, users } from "../../db/schema";
import { listAdminAudit } from "../admin/audit";
import type { Role } from "../auth/session";
import { formatDepartureDate } from "./format";
import { parseProgramInput } from "./programs";
import { getContentSettings, updateContentSettings } from "./settings";

registerTestSchema();

// The real requireRole runs; only the cookie jar and the session lookup are faked.
const session = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  const jar = new Map([[SESSION_COOKIE, { value: "token" }]]);
  return { cookies: () => Promise.resolve(jar) };
});
vi.mock(import("../auth/session"), async (original) => Object.assign({}, await original(), { validateSessionToken: session }));
vi.mock(import("next/cache"), async (original) => ({ ...await original(), updateTag: vi.fn() }));

// Well-formed but unusable hash: these users never log in, the session is mocked.
const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"A".repeat(22)}$${"A".repeat(43)}`;
const PERU = { mtpeCode: 10038, title: "Perú mágico", days: 8, nights: 7 };
const ids: Partial<Record<Role, string>> = {};
const db = () => getDb();
const allPrograms = () => db().select().from(programs);
const signInAs = (role: Role) => session.mockResolvedValue({ userId: ids[role]!, role });

async function created(input: object = PERU) {
  const result = await createProgram(input);
  if ("error" in result) throw new Error(result.error);
  return result;
}

beforeEach(async () => {
  await db().execute(sql`truncate ${programs}, ${stateChanges}, ${users} cascade`);
  // Truncating users cascades to settings; restore the single row the migration seeds.
  await db().insert(settings).values({ id: 1 }).onConflictDoNothing();
  for (const role of ["marketing", "producto", "administrador"] as const) {
    const [user] = await db().insert(users).values({ email: `${role}@megatravel.test`, passwordHash: HASH, role }).returning();
    ids[role] = user.id;
  }
  signInAs("producto");
});

test("021 R7: formats new and edited titles and cities and preserves values an editor resubmits unchanged", async () => {
  const { id } = await created({ ...PERU, title: "  RUTA   POR EL PERÚ ", cities: ["LIMA", "SAN JOSÉ DE MAYO"] });
  expect((await allPrograms())[0]).toMatchObject({ title: "Ruta por el Perú", cities: ["Lima", "San José de Mayo"] });
  await db().update(programs).set({ title: "  RUTA ANTIGUA ", cities: [" LIMA ", ""] }).where(eq(programs.id, id));
  expect(await updateProgram(id, 1, { days: 9, title: "RUTA ANTIGUA", cities: ["LIMA"] })).toEqual({ version: 2 });
  expect((await allPrograms())[0]).toMatchObject({ days: 9, title: "  RUTA ANTIGUA ", cities: [" LIMA ", ""] });
  expect(await updateProgram(id, 2, { title: "NUEVA RUTA", cities: ["LOS ÁNGELES"] })).toEqual({ version: 3 });
  expect((await allPrograms())[0]).toMatchObject({ title: "Nueva Ruta", cities: ["Los Ángeles"] });
});

test("017 R9: only administrators can set or clear an absolute HTTPS terms URL", async () => {
  const url = "https://example.com/terminos?version=2#condiciones";
  expect(await updateContentSettings({ version: 1, generalTermsUrl: url })).toStrictEqual({ error: "forbidden" });
  signInAs("administrador");
  expect(await updateContentSettings({ version: 1, generalTermsUrl: ` ${url} ` })).toMatchObject({ generalTermsUrl: url, updatedBy: ids.administrador });
  for (const value of ["http://example.com", "https://user@example.com", "//example.com", 42]) {
    expect(await updateContentSettings({ version: 2, generalTermsUrl: value })).toStrictEqual({ error: "validation" });
  }
  expect((await getContentSettings()).generalTermsUrl).toBe(url);
  expect(await updateContentSettings({ version: 2, generalTermsUrl: "  " })).toMatchObject({ generalTermsUrl: null });
  expect(await updateContentSettings({ version: 3, generalTermsUrl: null })).toMatchObject({ generalTermsUrl: null });
});

test("008 R5: the guarded settings action versions changes and accepts international WhatsApp", async () => {
  vi.mocked(updateTag).mockClear();
  expect(await updateContentSettingsAction({ version: 1, whatsapp: "+51 987 654 321" })).toEqual({ error: "forbidden" });
  expect(updateTag).not.toHaveBeenCalled();
  signInAs("administrador");
  expect(await updateContentSettingsAction({ version: 1, whatsapp: "+51 987 654 321" })).toEqual({ version: 2 });
  expect(await updateContentSettingsAction({ version: 1, legalNotice: "Obsoleto" })).toEqual({ error: "conflict" });
  expect(updateTag).toHaveBeenCalledOnce();
  const saved = await getContentSettings();
  expect(saved).toMatchObject({ version: 2, whatsapp: "51987654321", legalNotice: "" });
  const date = "2027-02-12";
  for (const selection of [undefined, date]) {
    const quote = new URL(programQuoteUrl(saved.whatsapp, PERU.title, PERU.mtpeCode, selection)!);
    expect(quote.href).toMatch(/^https:\/\/wa\.me\/51987654321\?/);
    expect(quote.searchParams.get("text")).toBe(
      `Hola, quiero cotizar Perú mágico (MTPE-10038)${selection ? ` con salida el ${formatDepartureDate(selection)}` : ""}.`);
  }
  expect((await db().execute(sql`select summary from cms_audit_events where entity = 'settings' and actor = ${ids.administrador}`)).rows)
    .toEqual([{ summary: { fields: ["whatsapp"] } }]);
});

test("008 R6: restores independent groups and retains local condition rows", async () => {
  const program = await created();
  expect(await updateProgram(program.id, 1, {
    hotelNotes: ["Hotel propio"], rateNotes: ["Tarifa propia"], supplementNotes: ["Suplemento propio"],
    useGlobalConditions: false, legalNotice: "Aviso propio",
  })).toEqual({ version: 2 });
  await db().insert(programListItems).values({ programId: program.id, kind: "condicion", body: "Condición propia", position: 0,
    createdBy: ids.producto, updatedBy: ids.producto });
  await db().update(settings).set({ defaultHotelNotes: ["Hotel global"], defaultRateNotes: ["Tarifa global"],
    defaultSupplementNotes: ["Suplemento global"], defaultConditions: ["Condición global"], legalNotice: "Aviso global" });
  vi.mocked(updateTag).mockClear();
  signInAs("marketing");
  expect(await restoreProgramTemplateAction(program.id, 2, "hotelNotes")).toEqual({ error: "forbidden" });
  signInAs("producto");
  expect(await restoreProgramTemplateAction(program.id, 1, "hotelNotes")).toEqual({ error: "conflict" });
  expect(updateTag).not.toHaveBeenCalled();
  expect(await restoreProgramTemplateAction(program.id, 2, "hotelNotes")).toEqual({ version: 3 });
  expect(await allPrograms()).toMatchObject([{ hotelNotes: ["Hotel global"], rateNotes: ["Tarifa propia"], useGlobalConditions: false }]);
  expect(await restoreProgramTemplateAction(program.id, 3, "rateNotes")).toEqual({ version: 4 });
  expect(await restoreProgramTemplateAction(program.id, 4, "supplementNotes")).toEqual({ version: 5 });
  expect(await restoreProgramTemplateAction(program.id, 5, "conditions")).toEqual({ version: 6 });
  expect(await restoreProgramTemplateAction(program.id, 6, "legalNotice")).toEqual({ version: 7 });
  expect(updateTag).toHaveBeenCalledTimes(5);
  expect(await allPrograms()).toMatchObject([{ rateNotes: ["Tarifa global"], supplementNotes: ["Suplemento global"], useGlobalConditions: true, legalNotice: null }]);
  expect(await db().select().from(programListItems)).toMatchObject([{ body: "Condición propia" }]);
  expect((await db().execute(sql`select action from cms_audit_events where entity_id = ${program.id} and action = 'restauracion'`)).rows).toHaveLength(5);
});

test("R13: a program keeps the MTPE code it was given, and notes copy the current templates", async () => {
  const defaults = { version: 1, defaultHotelNotes: [" Hotel v1 "], defaultRateNotes: ["Tarifa v1"],
    defaultSupplementNotes: ["Suplemento v1"], defaultConditions: ["Condiciones v1"], contactLabel: " Reservar " };
  expect(await updateContentSettings(defaults)).toEqual({ error: "forbidden" });
  signInAs("administrador");
  expect(await updateContentSettings({ version: 1, defaultConditions: [" "] })).toEqual({ error: "validation" });
  expect(await updateContentSettings(defaults)).toMatchObject({ contactLabel: "Reservar", updatedBy: ids.administrador });
  expect(await getContentSettings()).toMatchObject({ defaultHotelNotes: ["Hotel v1"] });
  signInAs("producto");

  const first = await created();
  const second = await created({ ...PERU, mtpeCode: 20001, title: "Turquía", cities: ["Estambul", " Capadocia "] });

  expect(first).toMatchObject({ mtpeCode: 10038, version: 1 });
  expect(second).toMatchObject({ mtpeCode: 20001, version: 1 });
  const [row] = await db().select().from(programs).where(eq(programs.id, second.id));
  expect(row).toMatchObject({
    state: "borrador",
    cities: ["Estambul", "Capadocia"],
    hotelNotes: ["Hotel v1"],
    rateNotes: ["Tarifa v1"],
    supplementNotes: ["Suplemento v1"],
    useGlobalConditions: true,
    createdBy: ids.producto,
  });
  signInAs("administrador");
  await updateContentSettings({ version: 2, defaultConditions: ["Condiciones v2"], defaultHotelNotes: ["Hotel v2"] });
  expect(await db().select().from(programListItems).where(eq(programListItems.programId, second.id)))
    .toMatchObject([{ kind: "condicion", body: "Condiciones v1", position: 0 }]);
  expect(await allPrograms()).toMatchObject([{ hotelNotes: ["Hotel v1"] }, { hotelNotes: ["Hotel v1"] }]);
});

test("R13: a code already in use is DUPLICATE_CODE and nothing is written", async () => {
  await created();

  expect(await createProgram({ ...PERU, title: "Turquía" })).toEqual({ error: "DUPLICATE_CODE" });

  expect(await allPrograms()).toMatchObject([{ mtpeCode: 10038, title: "Perú Mágico" }]);
});

test.each([
  ["no MTPE code", { title: "Perú", days: 8, nights: 7 }],
  ["MTPE code 0", { ...PERU, mtpeCode: 0 }],
  ["negative MTPE code", { ...PERU, mtpeCode: -10038 }],
  ["decimal MTPE code", { ...PERU, mtpeCode: 10038.5 }],
  ["MTPE code as text", { ...PERU, mtpeCode: "10038" }],
  ["MTPE code too big for integer", { ...PERU, mtpeCode: 2_147_483_648 }],
  ["no title", { mtpeCode: 10038, days: 8, nights: 7 }],
  ["blank title", { ...PERU, title: "  " }],
  ["zero days", { ...PERU, days: 0 }],
  ["negative lead days", { ...PERU, retirementLeadDays: -1 }],
  ["notes on create", { ...PERU, hotelNotes: "mine" }],
  ["unknown field", { ...PERU, state: "publicado" }],
  ["not an object", "Perú"],
])("createProgram with %s returns validation and writes nothing", async (_case, input) => {
  expect(await createProgram(input)).toEqual({ error: "validation" });
  expect(await allPrograms()).toEqual([]);
});

test("R9: of two saves from the same version the first wins and the second is a conflict that changes nothing", async () => {
  const { id } = await created();

  expect(await updateProgram(id, 1, { title: "Primero", days: 9 })).toEqual({ version: 2 });
  expect(await updateProgram(id, 1, { title: "Segundo", nights: 1 })).toEqual({ error: "conflict" });

  expect(await allPrograms()).toMatchObject([{ title: "Primero", days: 9, nights: 7, version: 2 }]);
});

test.each([
  ["estandar", { tier: "estandar" }], ["confort", { tier: "confort" }], ["plus", { tier: "plus" }],
  ["", { tier: null }], ["  ", { tier: null }], [null, { tier: null }], ["premium", null], [1, null],
])("024 R6: validates program tier %j", (tier, expected) => {
  expect(parseProgramInput({ tier }, "update")).toEqual(expected);
});

test("024 R6: saves and clears the optional tier with versioning and an audit entry", async () => {
  const { id } = await created();
  expect(await allPrograms()).toMatchObject([{ tier: null, version: 1 }]);
  expect(await updateProgram(id, 1, { tier: "confort" })).toEqual({ version: 2 });
  expect(await allPrograms()).toMatchObject([{ tier: "confort", version: 2 }]);
  const actor = { userId: ids.producto!, role: "producto" } as const;
  const { items } = await listAdminAudit(actor, { actor: actor.userId, record: "MTPE-10038", action: "cambio" });
  expect(items).toMatchObject([{ summary: "Categoría" }]);
  expect(await updateProgram(id, 1, { tier: "plus" })).toEqual({ error: "conflict" });
  expect(await updateProgram(id, 2, { tier: "" })).toEqual({ version: 3 });
  expect(await allPrograms()).toMatchObject([{ tier: null, version: 3 }]);
});

test.each(["borrador", "publicado", "retirado"] as const)("021 edits the new fields and rejects a stale edit in %s", async (state) => {
  const queries = vi.spyOn(NodePgSession.prototype, "prepareQuery");
  const { id } = await created({ ...PERU, destination: "  Valle Azul  ", flightLabel: "Vuelo incluido" });
  const insert = queries.mock.calls.map(([query]) => query.sql).find((statement) => statement.includes('insert into "programs"'));
  queries.mockRestore();
  expect(insert).toContain('"flight_label_typed"');
  expect(insert).not.toMatch(/"destination_id"|"category_id"|"flight_label"/);

  await db().update(programs).set({ state }).where(eq(programs.id, id));
  expect(await allPrograms()).toMatchObject([{ state, destination: "Valle Azul", flightLabelTyped: "Vuelo incluido" }]);
  expect(await updateProgram(id, 1, { flightLabel: "vuelo incluido" })).toEqual({ error: "validation" });

  expect(await updateProgram(id, 1, { destination: "   ", flightLabel: null })).toEqual({ version: 2 });
  expect(await updateProgram(id, 1, { destination: "Valle Verde", flightLabel: "Vuelo no incluido" })).toEqual({ error: "conflict" });
  expect(await allPrograms()).toMatchObject([{ state, destination: null, flightLabelTyped: null, version: 2 }]);
  expect(await updateProgram(id, 2, { destination: "  Valle Verde ", flightLabel: "Vuelo no incluido" })).toEqual({ version: 3 });
  expect(await allPrograms()).toMatchObject([{ state, destination: "Valle Verde", flightLabelTyped: "Vuelo no incluido", version: 3 }]);
});

test("015 R2: create and edit preserve the optional program details", async () => {
  const fields = {
    bookingUrl: "https://example.com/book",
    descriptionUrl: "https://example.com/description",
    reelUrl: "https://example.com/reel",
    reelCaption: "Conoce el destino",
    hotelNotes: [" Hotel sujeto a disponibilidad "],
    rateNotes: ["Por persona"],
    supplementNotes: ["Según temporada"],
    useGlobalConditions: false,
    legalNotice: "Aplican restricciones",
    relatedSubtitle: "Viajes relacionados",
  };
  const { id } = await created({ ...PERU, ...fields });
  expect(await allPrograms()).toMatchObject([{ ...fields, hotelNotes: ["Hotel sujeto a disponibilidad"] }]);
  const missing = "00000000-0000-4000-8000-000000000000";
  expect(await updateProgram(id, 1, { destinationId: missing })).toEqual({ error: "validation" });
  expect(await updateProgram(id, 1, { categoryId: missing })).toEqual({ error: "validation" });
  expect(await updateProgram(id, 1, { bookingUrl: "javascript:void(0)" })).toEqual({ error: "validation" });
  const cleared = { bookingUrl: null, useGlobalConditions: true };
  expect(await updateProgram(id, 1, cleared)).toEqual({ version: 2 });
  expect(await allPrograms()).toMatchObject([{ ...cleared, version: 2 }]);
});

test("T16b: origin and cruise line are saved, cleared to null, and a missing or malformed cruise line writes nothing", async () => {
  const { id } = await created();
  const [line] = await db().insert(cruiseLines).values({ name: "Royal Caribbean", createdBy: ids.producto!, updatedBy: ids.producto! }).returning();

  expect(await updateProgram(id, 1, { origin: "  Lima ", cruiseLineId: line.id })).toEqual({ version: 2 });
  expect(await allPrograms()).toMatchObject([{ origin: "Lima", cruiseLineId: line.id }]);
  expect(await updateProgram(id, 2, { origin: "  ", cruiseLineId: null })).toEqual({ version: 3 });
  expect(await allPrograms()).toMatchObject([{ origin: null, cruiseLineId: null }]);

  for (const data of [{ cruiseLineId: "00000000-0000-4000-8000-000000000000" }, { cruiseLineId: "royal" }]) {
    expect(await updateProgram(id, 3, { origin: "Cusco", ...data })).toEqual({ error: "validation" });
  }
  expect(await createProgram({ ...PERU, mtpeCode: 20001, cruiseLineId: "00000000-0000-4000-8000-000000000000" })).toEqual({ error: "validation" });
  expect(await allPrograms()).toMatchObject([{ origin: null, cruiseLineId: null, version: 3 }]);

  const longOrigin = "x".repeat(201); // catalog names have no length cap (spec 009 §6)
  expect(await updateProgram(id, 3, { origin: longOrigin })).toEqual({ version: 4 });
  expect(await allPrograms()).toMatchObject([{ origin: longOrigin, version: 4 }]);
});

test("updateProgram rejects bad ids, versions and data with validation", async () => {
  const { id } = await created();

  for (const [badId, version, data] of [
    ["not-a-uuid", 1, { title: "X" }],
    [id, 0, { title: "X" }],
    [id, 2_147_483_648, { title: "X" }],
    [id, 1, { days: 2_147_483_648 }],
    [id, 1, {}],
    [id, 1, { cities: ["Lima", ""] }],
    [id, 1, { mtpeCode: 20001 }],
  ]) {
    expect(await updateProgram(badId, version, data)).toEqual({ error: "validation" });
  }
  expect(await createProgram({ ...PERU, nights: 2_147_483_648 })).toEqual({ error: "validation" });
  expect(await allPrograms()).toMatchObject([{ title: "Perú Mágico", version: 1 }]);
});

test("013 R2: «Nuevo» badge are saved on create and update, and cleared to null", async () => {
  const badge = { newBadgeEnabled: true, newBadgeLabel: " Nuevo 2027 ", newBadgeEndsOn: "2027-02-28" };
  const { id } = await created({ ...PERU, ...badge });
  expect(await allPrograms()).toMatchObject([{ ...badge, newBadgeLabel: "Nuevo 2027" }]);

  const cleared = { newBadgeEnabled: false, newBadgeLabel: "  ", newBadgeEndsOn: null };
  expect(await updateProgram(id, 1, cleared)).toEqual({ version: 2 });
  expect(await allPrograms()).toMatchObject([{ ...cleared, newBadgeLabel: null }]);
  expect(await updateProgram(id, 2, { newBadgeLabel: "x".repeat(30) })).toEqual({ version: 3 });
});

test.each(["2000-01-01", "2100-12-31", "2028-02-29", "2000-02-29"])(
  "013 R2: «Nuevo» end date %s is inside the 2000-01-01..2100-12-31 range and is saved",
  async (newBadgeEndsOn) => {
    const { id } = await created({ ...PERU, newBadgeEndsOn });
    expect(await allPrograms()).toMatchObject([{ newBadgeEndsOn }]);
    expect(await updateProgram(id, 1, { newBadgeEndsOn })).toEqual({ version: 2 });
  },
);

test.each([
  { featuredPriority: 1 }, { bookingUrl: "http://example.test" }, { reelUrl: "javascript:alert(1)" },
  { newBadgeEnabled: "true" }, { newBadgeEnabled: null }, { newBadgeLabel: "x".repeat(31) }, { newBadgeLabel: 5 },
  { newBadgeEndsOn: "2027-02-30" }, { newBadgeEndsOn: "28/02/2027" }, { newBadgeEndsOn: "" },
  { newBadgeEndsOn: "1999-12-31" }, { newBadgeEndsOn: "2101-01-01" }, { newBadgeEndsOn: "0050-01-01" },
  { newBadgeEndsOn: "2027-13-01" }, { newBadgeEndsOn: "2027-00-10" }, { newBadgeEndsOn: "2027-04-31" },
  { newBadgeEndsOn: "2100-02-29" }, { newBadgeEndsOn: "2027-1-01" }, { newBadgeEndsOn: "2027-01-01T00:00" },
])("013 R2: %j is a validation error on create and update; nothing is written", async (bad) => {
  const { id } = await created();
  expect(await createProgram({ ...PERU, mtpeCode: 20002, ...bad })).toEqual({ error: "validation" });
  expect(await updateProgram(id, 1, bad)).toEqual({ error: "validation" });
  expect(await allPrograms()).toMatchObject([{ version: 1, newBadgeEnabled: false }]);
});

test.each([undefined, "", "   "])("R6: setProgramState with reason %j is a validation error and nothing changes", async (reason) => {
  const { id } = await created();

  expect(await setProgramState(id, "retirado", reason)).toEqual({ error: "validation" });

  expect(await allPrograms()).toMatchObject([{ state: "borrador", version: 1 }]);
  expect(await db().$count(stateChanges)).toBe(0);
});

test("R6: with a reason the change is logged as manual with its author, and bumps the version (ADR-005)", async () => {
  const { id } = await created();
  signInAs("administrador");

  expect(await setProgramState(id, "publicado", "Listo")).toEqual({ version: 2 });
  expect(await setProgramState(id, "retirado", "  Sin hoteles  ")).toEqual({ version: 3 });
  expect(await setProgramState(id, "retirado", "Otra vez")).toEqual({ error: "validation" });
  expect(await setProgramState(id, "borrador", "Volver")).toEqual({ error: "validation" });

  expect(await allPrograms()).toMatchObject([{ state: "retirado", version: 3, updatedBy: ids.administrador }]);
  expect(await db().select().from(stateChanges).orderBy(stateChanges.changedAt)).toMatchObject([
    { entity: "program", entityId: id, fromState: "borrador", toState: "publicado", reason: "Listo", source: "manual", actor: ids.administrador },
    { entity: "program", entityId: id, fromState: "publicado", toState: "retirado", reason: "Sin hoteles", source: "manual", actor: ids.administrador },
  ]);
  expect(await updateProgram(id, 1, { title: "Editor abierto" })).toEqual({ error: "conflict" });
});

test("setProgramState on a missing program is a conflict", async () => {
  expect(await setProgramState("00000000-0000-4000-8000-000000000000", "retirado", "Motivo")).toEqual({ error: "conflict" });
});

test("R7: Marketing is rejected on the server and nothing is written", async () => {
  const { id } = await created();
  signInAs("marketing");

  expect(await createProgram(PERU)).toEqual({ error: "forbidden" });
  expect(await updateProgram(id, 1, { title: "Marketing" })).toEqual({ error: "forbidden" });
  expect(await setProgramState(id, "publicado", "Motivo")).toEqual({ error: "forbidden" });

  expect(await allPrograms()).toMatchObject([{ title: "Perú Mágico", state: "borrador", version: 1 }]);
  expect(await db().$count(stateChanges)).toBe(0);
});

test("A-01: a database error keeps operation and SQLSTATE but drops catalog text and account ids", async () => {
  const missingActor = "00000000-0000-4000-8000-000000000000";
  session.mockResolvedValue({ userId: missingActor, role: "producto" });
  const error: Error = await createProgram({ ...PERU, title: "Texto de catálogo A-01" }).then(
    () => expect.fail("expected a database error"),
    (caught: Error) => caught,
  );

  expect(error.message).toBe("createProgram: database error 23503");
  expect(error.cause).toBeUndefined();
  const logged = `${error.stack} ${JSON.stringify(error)}`;
  for (const secret of ["Texto de catálogo A-01", missingActor, ids.producto!]) expect(logged).not.toContain(secret);
  expect(await allPrograms()).toEqual([]);
});
