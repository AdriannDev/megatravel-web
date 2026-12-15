import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { upsertCatalogItemAction as upsert } from "../../app/admin/catalogos/actions";
import { confirmDelete, previewDelete } from "../../app/admin/programas/actions";
import { getDb } from "../../db/client";
import * as s from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import type { Role } from "../auth/session";
import { type CatalogKind, listCatalogItems } from "./catalogs";

registerTestSchema();

// Real requireRole: only the session lookup is faked.
const lookup = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE: name } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  return { cookies: async () => new Map([[name, { value: "catalogs" }]]) };
});
vi.mock(import("../auth/session"), async (real) => ({ ...(await real()), validateSessionToken: lookup }));

const db = () => getDb();
const staff: Partial<Record<Role, string>> = {};
const as = (role: Role) => lookup.mockResolvedValue({ role, userId: staff[role]! });
const TABLES = [s.countries, s.airlines, s.hotelCategories, s.zones, s.categories, s.destinations, s.origins, s.cruiseLines, s.tourCatalog];
const sizes = () => Promise.all(TABLES.map((table) => db().$count(table)));

// One valid new entry per kind.
const NEW = {
  country: { name: "Italia", iso2: "it", cities: [" Roma "] },
  airline: { name: "Iberia", iata: "IB", color: "#D7192D", logoBg: "#f8fafc" },
  hotelCategory: { name: "Primera" },
  zone: { name: "Europa" },
  category: { name: "Cultural" },
  destination: { name: "Italia" },
  origin: { name: "CDMX" },
  cruiseLine: { name: "MSC" },
  tour: { name: "Capri", body: "Excursión en barco", amount: "90.50", city: " Nápoles " },
};

beforeEach(async () => {
  await db().execute(sql`truncate ${s.programs}, ${s.users}, ${s.mediaAssets}, ${sql.join(TABLES, sql`, `)} cascade`);
  const hash = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
  for (const role of ["marketing", "producto", "administrador"] as const)
    [{ id: staff[role] }] = await db().insert(s.users).values({ role, email: `${role}@catalogs.test`, passwordHash: hash }).returning();
  as("producto");
});

// R19: role × action. Marketing never writes; producto and administrador hold taxonomies.write.
test.each([
  ["marketing", { error: "forbidden" }],
  ["producto", { id: expect.any(String) }],
  ["administrador", { id: expect.any(String) }],
] as const)("%s creating each catalog kind → %o", async (role, expected) => {
  as(role);
  for (const [kind, data] of Object.entries(NEW)) expect(await upsert(kind, null, data)).toEqual(expected);
  expect(await sizes()).toEqual(TABLES.map(() => (role === "marketing" ? 0 : 1)));
});

test("Marketing cannot rename either: forbidden and nothing changes", async () => {
  const { id } = (await upsert("zone", null, { name: "Europa" })) as { id: string };
  as("marketing");
  expect(await upsert("zone", id, { name: "Asia" })).toEqual({ error: "forbidden" });
  expect((await db().select().from(s.zones))[0].name).toBe("Europa");
});

test("role lost between the action check and the write: forbidden, nothing stored", async () => {
  lookup.mockResolvedValueOnce({ role: "producto", userId: staff.producto }).mockResolvedValueOnce({ role: "marketing", userId: staff.marketing });
  expect(await upsert("zone", null, { name: "Europa" })).toEqual({ error: "forbidden" });
  expect(await db().$count(s.zones)).toBe(0);
});

test("create stores the whitelisted fields, codes upper-case, and the actor", async () => {
  for (const [kind, data] of Object.entries(NEW)) await upsert(kind, null, data);
  expect(await db().select().from(s.countries)).toMatchObject([{ iso2: "IT", flagKey: null, cities: ["Roma"], createdBy: staff.producto }]);
  expect(await db().select().from(s.airlines)).toMatchObject([{ iata: "IB", color: "#D7192D", logoBg: "#f8fafc" }]);
  expect(await db().select().from(s.tourCatalog)).toMatchObject([{ body: "Excursión en barco", amount: "90.50", city: "Nápoles" }]);
  expect(await db().select().from(s.destinations)).toMatchObject([{ name: "Italia" }]);
});

test("021 R7: formats new and edited countries and cities and preserves untouched entries", async () => {
  const { id } = (await upsert("country", null, { name: "ESTADOS UNIDOS", cities: ["LOS ÁNGELES"] })) as { id: string };
  const country = async () => (await db().select().from(s.countries).where(eq(s.countries.id, id)))[0];
  expect(await country()).toMatchObject({ name: "Estados Unidos", cities: ["Los Ángeles"] });
  await db().update(s.countries).set({ name: "ESTADOS UNIDOS", cities: ["LOS ÁNGELES"] }).where(eq(s.countries.id, id));
  expect(await upsert("country", id, { name: "ESTADOS UNIDOS", cities: ["LOS ÁNGELES"], iso2: "us" })).toEqual({ id });
  expect(await country()).toMatchObject({ name: "ESTADOS UNIDOS", cities: ["LOS ÁNGELES"], iso2: "US" });
  expect(await upsert("country", id, { cities: ["LOS ÁNGELES", "NUEVA YORK"] })).toEqual({ id });
  expect(await country()).toMatchObject({ name: "ESTADOS UNIDOS", cities: ["Los Ángeles", "Nueva York"] });
});

test("rename changes only the given fields; an unknown id is a conflict", async () => {
  const { id } = (await upsert("airline", null, NEW.airline)) as { id: string };
  as("administrador");
  expect(await upsert("airline", id, { name: "Iberia Express" })).toEqual({ id });
  expect(await db().select({ name: s.airlines.name, iata: s.airlines.iata, by: s.airlines.updatedBy }).from(s.airlines).where(eq(s.airlines.id, id)))
    .toEqual([{ name: "Iberia Express", iata: "IB", by: staff.administrador }]);
  expect(await upsert("airline", id, { iata: null })).toEqual({ id });
  expect(await upsert("zone", "00000000-0000-4000-8000-000000000000", { name: "Asia" })).toEqual({ error: "conflict" });
  const events = await db().select().from(s.cmsAuditEvents).where(eq(s.cmsAuditEvents.entityId, id));
  expect(events).toHaveLength(3);
  expect(events).toContainEqual(expect.objectContaining({
    entity: "catalog", action: "cambio", actor: staff.administrador, record: "Iberia Express",
    summary: { fields: ["name"] },
  }));
});

test("a repeated name or code is validation and nothing is written", async () => {
  for (const [kind, data] of Object.entries(NEW)) await upsert(kind, null, data);
  const before = await sizes();
  for (const [kind, data] of Object.entries(NEW)) expect(await upsert(kind, null, data)).toEqual({ error: "validation" });
  expect(await upsert("country", null, { name: "Italy", iso2: "IT" })).toEqual({ error: "validation" });
  expect(await upsert("airline", null, { name: "Otra", iata: "ib" })).toEqual({ error: "validation" });
  const { id } = (await upsert("zone", null, { name: "Asia" })) as { id: string };
  expect(await upsert("zone", id, { name: "Europa" })).toEqual({ error: "validation" });
  expect(await sizes()).toEqual(before.map((n, i) => (TABLES[i] === s.zones ? n + 1 : n)));
});

test.each([
  ["planet", null, { name: "X" }],
  ["zone", "1", { name: "X" }],
  ["zone", null, { name: "  " }],
  ["zone", null, {}],
  ["zone", null, { name: "X", iso2: "IT" }],
  ["zone", null, [{ name: "X" }]],
  ["country", null, { name: "X", iso2: "ITA" }],
  ["country", null, { name: "X", cities: ["  "] }],
  ["country", null, { name: "X", flagKey: "https://example.com/it.svg" }],
  ["airline", null, { name: "X", iata: "I" }],
  ["airline", null, { name: "X", color: "red" }],
  ["airline", null, { name: "X", logoBg: "red" }],
  ["airline", null, { name: "X", logoKey: "logo.png" }],
  ["tour", null, { name: "X" }],
  ["tour", null, { name: "X", body: "", amount: "-1" }],
  ["tour", null, { name: "X", body: "", amount: "1.234" }],
  ["tour", null, { name: "X", body: "", city: "  " }],
  ["tour", null, { name: "X", body: "", mediaAssetId: "00000000-0000-4000-8000-000000000000" }],
] as const)("%s %s %o is validation", async (kind, id, data) => {
  expect(await upsert(kind, id, data)).toEqual({ error: "validation" });
  expect(await sizes()).toEqual(TABLES.map(() => 0));
});

test("deleting a catalog entry in use is a conflict; unused, it deletes", async () => {
  as("administrador");
  const { id: country } = (await upsert("country", null, NEW.country)) as { id: string };
  const [{ id: program }] = await db().insert(s.programs).values({ mtpeCode: 10001, title: "Roma", days: 5, nights: 4 }).returning();
  await db().insert(s.programCountries).values({ programId: program, targetId: country });
  expect(await previewDelete("country", country)).toEqual({ error: "conflict" });
  await db().delete(s.programCountries);
  const issued = (await previewDelete("country", country)) as { counts: Record<string, number>; token: string };
  expect(await confirmDelete("country", country, issued)).toEqual({ deleted: { countries: 1 } });
});

test("R16: listCatalogItems returns every catalog sorted by name ascending with its own columns", async () => {
  await upsert("country", null, { name: "Perú", iso2: "pe" });
  await upsert("country", null, { name: "Argentina", iso2: "ar" });
  await upsert("airline", null, { name: "LATAM", iata: "la", color: "#1B0088" });
  await upsert("airline", null, { name: "Aeroméxico" });
  await upsert("tour", null, { name: "Toledo", body: "Medio día", amount: 60 });
  await upsert("tour", null, { name: "Alcalá", body: "Incluido", amount: null });
  for (const kind of ["hotelCategory", "zone", "category", "destination", "origin", "cruiseLine"] as const) {
    await upsert(kind, null, { name: "Zeta" });
    await upsert(kind, null, { name: "Alfa" });
  }
  as("marketing");
  expect(await listCatalogItems("country")).toEqual([
    { id: expect.any(String), name: "Argentina", iso2: "AR", flagKey: null, cities: [] },
    { id: expect.any(String), name: "Perú", iso2: "PE", flagKey: null, cities: [] },
  ]);
  expect(await listCatalogItems("airline")).toEqual([
    { id: expect.any(String), name: "Aeroméxico", iata: null, color: null, logoKey: null, logoBg: null },
    { id: expect.any(String), name: "LATAM", iata: "LA", color: "#1B0088", logoKey: null, logoBg: null },
  ]);
  expect(await listCatalogItems("tour")).toEqual([
    { id: expect.any(String), name: "Alcalá", body: "Incluido", amount: null, city: null, mediaAssetId: null },
    { id: expect.any(String), name: "Toledo", body: "Medio día", amount: "60.00", city: null, mediaAssetId: null },
  ]);
  for (const kind of ["hotelCategory", "zone", "category", "destination", "origin", "cruiseLine"] satisfies CatalogKind[]) {
    expect(await listCatalogItems(kind)).toEqual([
      { id: expect.any(String), name: "Alfa" },
      { id: expect.any(String), name: "Zeta" },
    ]);
  }
});

// Spec 005 R4: flag_key and logo_key only take the object_key of an image in their own folder, or null.
test("flagKey and logoKey accept an image key of their folder or null; URLs and other folders are validation", async () => {
  const asset = (folder: "paises_banderas" | "aerolineas" | "programas", objectKey: string, kind: "image" | "video" = "image") => ({
    folder, kind, source: "r2" as const, objectKey, mimeType: "image/webp", bytes: 10, width: 10, sha256: "b".repeat(64), title: objectKey,
  });
  const FLAG = "develop/paises_banderas/0b6f8f2e-0000-4000-8000-000000000001.webp";
  const LOGO = "develop/aerolineas/0b6f8f2e-0000-4000-8000-000000000002.webp";
  const PHOTO = "develop/programas/0b6f8f2e-0000-4000-8000-000000000003.webp";
  const CLIP = "develop/paises_banderas/0b6f8f2e-0000-4000-8000-000000000004.mp4";
  await db().insert(s.mediaAssets).values([asset("paises_banderas", FLAG), asset("aerolineas", LOGO), asset("programas", PHOTO), asset("paises_banderas", CLIP, "video")]);
  const { id: country } = (await upsert("country", null, { name: "Perú", flagKey: FLAG })) as { id: string };
  const { id: airline } = (await upsert("airline", null, { name: "LATAM", logoKey: LOGO })) as { id: string };
  for (const flagKey of ["https://flagcdn.com/pe.svg", "//flagcdn.com/pe.svg", LOGO, PHOTO, CLIP, "develop/paises_banderas/missing.webp"])
    expect(await upsert("country", country, { flagKey })).toEqual({ error: "validation" });
  for (const logoKey of ["https://images.kiwi.com/airlines/64/LA.png", FLAG, "develop/aerolineas/missing.webp"])
    expect(await upsert("airline", airline, { logoKey })).toEqual({ error: "validation" });
  expect(await upsert("country", null, { name: "Chile", flagKey: LOGO })).toEqual({ error: "validation" });
  const [image] = await db().select().from(s.mediaAssets).where(eq(s.mediaAssets.objectKey, PHOTO));
  const [video] = await db().select().from(s.mediaAssets).where(eq(s.mediaAssets.objectKey, CLIP));
  expect(await upsert("tour", null, { ...NEW.tour, mediaAssetId: video.id })).toEqual({ error: "validation" });
  expect(await upsert("tour", null, { ...NEW.tour, mediaAssetId: image.id })).toHaveProperty("id");
  expect(await listCatalogItems("tour")).toMatchObject([{ mediaAssetId: image.id }]);
  expect(await db().select({ flagKey: s.countries.flagKey }).from(s.countries)).toEqual([{ flagKey: FLAG }]);
  expect(await db().select({ logoKey: s.airlines.logoKey }).from(s.airlines)).toEqual([{ logoKey: LOGO }]);
  expect(await upsert("country", country, { flagKey: null })).toEqual({ id: country });
  expect(await db().select({ flagKey: s.countries.flagKey }).from(s.countries)).toEqual([{ flagKey: null }]);
  as("marketing");
  expect(await upsert("airline", airline, { logoKey: null })).toEqual({ error: "forbidden" });
});
