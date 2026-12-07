import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { cacheLife, cacheTag } from "next/cache";
import { readFileSync } from "node:fs";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, sql } from "drizzle-orm";
import { departures, mediaAssets, programMedia, programRelated, programs, settings, zones } from "../../db/schema";
import { getDb } from "../../db/client";
import { getAgencyConfig, getPublishedProgramDetail, parsePublicProgramCode } from "./public-detail";
import { loadPublishedCatalogSnapshot } from "./public-catalog";
import { programTag } from "./cache";

vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
// Pass-through spy: the R20 day-change test emulates what Next's nested "use cache" would freeze.
vi.mock("./public-catalog", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./public-catalog")>();
  return { ...actual, loadPublishedCatalogSnapshot: vi.fn(actual.loadPublishedCatalogSnapshot) };
});

describe("parsePublicProgramCode (R15, R16)", () => {
  test.each([["10038", 10038], ["1", 1], ["2147483647", 2_147_483_647]])("%j → %i", (raw, code) => {
    expect(parsePublicProgramCode(raw)).toBe(code);
  });

  test.each(["abc", "0", "-5", "9999999999", "2147483648", "010038", " 10038", "10038 ", "1.5", "1e3", "MTPE-10038", ""])(
    "%j → null", (raw) => {
      expect(parsePublicProgramCode(raw)).toBeNull();
    });
});

// Own database, created and dropped here: other test files truncate the catalog tables in the shared one.
const TEST_URL = process.env.TEST_DATABASE_URL ?? "";
const DB_NAME = `megatravel_test_public_detail_${process.pid}`;
const server = drizzle({ connection: TEST_URL || "postgresql://missing" });
const dropOwn = () => server.execute(sql.raw(`drop database if exists "${DB_NAME}" with (force)`));
// 2027-03-10 22:00 in Lima is already 2027-03-11 in UTC: "today" must come from settings.timezone, whatever TZ runs.
const NOW = new Date("2027-03-11T03:00:00Z");
const ENV = ["AGENCY_CONTACT_EMAIL", "AGENCY_CONTACT_PHONE", "NEXT_PUBLIC_SITE_URL"] as const;
const env = (values: Partial<Record<(typeof ENV)[number], string>> = {}) => {
  for (const name of ENV) vi.stubEnv(name, values[name] ?? "");
};

beforeAll(async () => {
  if (!TEST_URL) throw new Error("TEST_DATABASE_URL is required for database tests");
  await dropOwn();
  await server.execute(sql.raw(`create database "${DB_NAME}"`));
  vi.stubEnv("DATABASE_URL", new URL(`/${DB_NAME}`, TEST_URL).href);
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});

// Close the app pool first so the drop leaves nothing behind.
afterAll(async () => {
  await getDb().$client.end();
  await dropOwn();
  await server.$client.end();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const conn = () => getDb();
const codesOf = async (code: number) => (await getPublishedProgramDetail(code))?.relatedPrograms.map((card) => card.program.code);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  env();
  await conn().execute(sql`truncate ${programs}, ${zones}, ${mediaAssets} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima", whatsapp: "+51 999 888 777", legalNotice: "  " });
  const [orient, asia] = await conn().insert(zones).values([{ name: "Medio Oriente" }, { name: "Asia" }]).returning();
  const common = { state: "publicado", days: 8, nights: 7, retirementLeadDays: 2, zoneId: orient.id } as const;
  const rows = await conn().insert(programs).values([
    { ...common, mtpeCode: 10038, title: "Turquía y Grecia", origin: "drive-secret" },
    { ...common, mtpeCode: 10039, title: "Dubái" },
    { ...common, mtpeCode: 10040, title: "Jordania" },
    { ...common, mtpeCode: 10041, title: "Egipto" },
    { ...common, mtpeCode: 10042, title: "Israel" },
    { ...common, mtpeCode: 10043, title: "Omán" },
    { ...common, mtpeCode: 30001, title: "Borrador", state: "borrador" },
    { ...common, mtpeCode: 30002, title: "Retirado", state: "retirado" },
    { ...common, mtpeCode: 30003, title: "Sin cupo" },
    { ...common, mtpeCode: 30004, title: "Vencido" },
    { ...common, mtpeCode: 30005, title: "Sin salidas" },
    { ...common, mtpeCode: 20001, title: "Japón", zoneId: asia.id },
    { ...common, mtpeCode: 20002, title: "Sin zona", zoneId: null },
  ]).returning();
  const id = Object.fromEntries(rows.map((row) => [row.mtpeCode, row.id]));
  const sale = (code: number, date: string, quota = 10) =>
    ({ programId: id[code], date, priceDouble: "1000", quota, quotaVisible: true, state: "publicado" as const });
  await conn().insert(departures).values([
    sale(10038, "2027-03-13"), // cutoff 2027-03-11: still available in Lima, although UTC is already there
    sale(10039, "2027-05-01"), sale(10040, "2027-04-01"), sale(10041, "2027-04-01"), sale(10042, "2027-06-01"),
    sale(10043, "2027-07-01"), sale(30001, "2027-05-01"), sale(30002, "2027-05-01"), sale(30003, "2027-05-01", 0),
    sale(30004, "2027-03-12"), // cutoff 2027-03-10 = today in Lima: gone
    sale(20001, "2027-05-01"), sale(20002, "2027-05-01"),
  ]);
  await conn().insert(programRelated).values([
    // Inserted out of order: `position` decides. Drafts, retired, sold out and expired never show.
    ...[[10040, 3], [30002, 0], [10043, 1], [30001, 2], [30003, 4], [30004, 5]].map(([code, position]) =>
      ({ programId: id[10039], relatedId: id[code], position })),
    // Manual rows exist but none is available: no fallback to the zone.
    ...[[30001, 0], [30002, 1]].map(([code, position]) => ({ programId: id[10040], relatedId: id[code], position })),
  ]);
  // 005 R13, R14: every slot for 10038, a card for 10041 and media on the draft 30001 that must never be read.
  const keys = ["hero", "g1", "g2", "visual", "dia1", "pax", "card", "borrador"];
  const assets = await conn().insert(mediaAssets).values(keys.map((key) => ({
    folder: key === "pax" ? "experiencias_pasajeros" as const : "programas" as const, kind: "image" as const, source: "r2" as const,
    objectKey: `develop/programas/${key}.webp`, mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "a".repeat(64),
    title: key, alt: `Alt ${key}`,
  }))).returning();
  const asset = Object.fromEntries(assets.map((row) => [row.title, row.id]));
  const media = (code: number, key: string, slot: typeof programMedia.$inferInsert.slot, position = 0, caption = "") =>
    ({ programId: id[code], mediaAssetId: asset[key], slot, position, caption });
  await conn().insert(programMedia).values([
    media(10038, "hero", "hero"), media(10038, "g2", "gallery", 1), media(10038, "g1", "gallery", 0), media(10038, "visual", "visual"),
    media(10038, "dia1", "itinerary", 0, "Día 1"), media(10038, "pax", "passenger", 0, "Grupo de marzo"),
    media(10041, "card", "card"), media(30001, "borrador", "hero"), media(30001, "borrador", "card"),
  ]);
});

const img = (key: string) => ({ url: `https://media.test/develop/programas/${key}.webp`, alt: `Alt ${key}` });

describe("getPublishedProgramDetail against PostgreSQL (R16, R18, R20, R22)", () => {
  test("R16: a published program available today in the agency time zone loads without internal data", async () => {
    env({ NEXT_PUBLIC_SITE_URL: "https://bloqueosmegatravel.pe/" });
    const detail = await getPublishedProgramDetail(10038);
    expect(detail?.program).toMatchObject({ code: 10038, title: "Turquía y Grecia", zone: "Medio Oriente" });
    expect(detail?.program.departures.map((row) => row.date)).toEqual(["2027-03-13"]);
    expect(detail?.shareUrl).toBe("https://bloqueosmegatravel.pe/programas/10038");
    expect(JSON.stringify(detail)).not.toMatch(/drive-secret|"id"|"origin"|"state"|"zoneId"|"position"|created_|updated_/);
  });

  test.each([[30001, "draft"], [30002, "retired"], [30003, "sold out"], [30004, "expired by retirementLeadDays"],
    [30005, "no departures"], [99999, "missing"]])("R16: %i (%s) → null", async (code) => {
    expect(await getPublishedProgramDetail(code)).toBeNull();
  });

  test("R18: manual related programs follow `position` and keep only available ones", async () => {
    expect(await codesOf(10039)).toEqual([10043, 10040]);
    expect(await codesOf(10040)).toEqual([]);
  });

  test("R18: without manual rows, up to 4 of the same zone by next departure, then MTPE code", async () => {
    const detail = await getPublishedProgramDetail(10038);
    expect(detail?.relatedPrograms.map((card) => card.program.code)).toEqual([10040, 10041, 10039, 10042]);
    expect(detail?.relatedPrograms[0]).toMatchObject({
      departuresHref: "/programas/10040#salidas", detailHref: "/programas/10040", image: null,
    });
  });

  test("R13: related cards carry their real card image from the snapshot, or null for the brand fallback", async () => {
    const cards = (await getPublishedProgramDetail(10038))?.relatedPrograms;
    expect(cards?.map((card) => [card.program.code, card.image])).toEqual([[10040, null], [10041, img("card")], [10039, null], [10042, null]]);
  });

  test("R14: a published program loads its media by slot and order, without internal ids", async () => {
    const detail = await getPublishedProgramDetail(10038);
    expect(detail?.media).toEqual({
      heroImage: img("hero"), gallery: [img("g1"), img("g2")], visualImage: img("visual"),
      itineraryPhotos: [{ ...img("dia1"), caption: "Día 1" }],
    });
    expect(detail?.passengerPhotos).toEqual([{ ...img("pax"), caption: "Grupo de marzo" }]);
    expect(JSON.stringify(detail)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
  });

  test("R14, RF-09: a program without media gets empty slots, so ProgramDetail hides those blocks", async () => {
    const detail = await getPublishedProgramDetail(10039);
    expect(detail?.media).toEqual({ heroImage: null, gallery: [], visualImage: null, itineraryPhotos: [] });
    expect(detail?.passengerPhotos).toEqual([]);
  });

  test.each([[30001, "draft"], [30002, "retired"]])(
    "R14: %i (%s) → null and its id never reaches a program_media read", async (code) => {
      const [{ id }] = await conn().select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, code));
      const queries = vi.spyOn(conn().$client, "query");
      expect(await getPublishedProgramDetail(code)).toBeNull();
      const mediaReads = queries.mock.calls.filter((call: unknown) => JSON.stringify(call).includes("program_media"));
      queries.mockRestore();
      expect(mediaReads).toHaveLength(1); // only the snapshot's grouped card read, over published ids
      expect(JSON.stringify(mediaReads)).not.toContain(id);
    });

  test("R18: no zone or no available peers → []", async () => {
    expect(await codesOf(20001)).toEqual([]);
    expect(await codesOf(20002)).toEqual([]);
  });

  test("R20: related programs come from the cached snapshot, not one query per card (no N+1)", async () => {
    const count = async (code: number) => {
      const queries = vi.spyOn(conn().$client, "query");
      await getPublishedProgramDetail(code);
      const calls = queries.mock.calls.length;
      queries.mockRestore();
      return calls;
    };
    expect(await count(10038)).toBe(await count(20001)); // 4 related vs. none
  });

  test("R20: cached under the catalog and program tags for at most 60 seconds", async () => {
    vi.mocked(cacheTag).mockClear();
    vi.mocked(cacheLife).mockClear();
    await getPublishedProgramDetail(10038);
    expect(cacheTag).toHaveBeenCalledWith("public-catalog", "public-program-10038");
    expect(cacheTag).toHaveBeenCalledWith("public-catalog");
    expect(cacheLife).toHaveBeenCalledWith({ stale: 30, revalidate: 60, expire: 60 });
    expect(readFileSync(new URL("./public-detail.ts", import.meta.url), "utf8").match(/"use cache";/g)).toHaveLength(2);
  });

  test("R20, RNF-07: a related program expired at midnight in Lima is gone 20 s after midnight, though the program entry is older", async () => {
    // 10043 departs 2027-03-13: its cutoff (2027-03-11) starts at 00:00 in Lima = 05:00 UTC.
    await conn().update(departures).set({ date: "2027-03-13" })
      .where(eq(departures.programId, sql`(select id from ${programs} where ${programs.mtpeCode} = 10043)`));
    const before = new Date("2027-03-11T04:59:40Z"); // 23:59:40 on 2027-03-10 in Lima
    const after = new Date("2027-03-11T05:00:20Z"); // 00:00:20 on 2027-03-11 in Lima, 40 s later
    vi.setSystemTime(before);
    expect(await codesOf(10039)).toEqual([10043, 10040]);
    const frozenSnapshot = await loadPublishedCatalogSnapshot();
    // Emulates Next: the per-program entry (tagged programTag) was created `before` and lives 60 s; whatever it awaits
    // is frozen with it. Each entry awaited outside it is fresh. Old entries must not keep 10043 for up to 120 s.
    vi.setSystemTime(after);
    vi.mocked(cacheTag).mockClear();
    const insideProgramEntry = () => vi.mocked(cacheTag).mock.calls.some((tags) => tags.includes(programTag(10039)));
    vi.mocked(loadPublishedCatalogSnapshot).mockImplementationOnce(async () =>
      insideProgramEntry() ? frozenSnapshot : (await vi.importActual<typeof import("./public-catalog")>("./public-catalog"))
        .loadPublishedCatalogSnapshot());
    expect(await codesOf(10039)).toEqual([10040]);
  });
});

describe("getAgencyConfig (R17, R22)", () => {
  test("settings give WhatsApp; an empty legal notice and missing env give null", async () => {
    expect(await getAgencyConfig()).toEqual({
      contact: { whatsapp: "+51 999 888 777", email: null, phone: null }, legalNotice: null, siteUrl: null, timezone: "America/Lima",
    });
  });

  test("valid env and legal notice are returned trimmed", async () => {
    await conn().update(settings).set({ whatsapp: "", legalNotice: " Precios sujetos a cambio. " });
    env({ AGENCY_CONTACT_EMAIL: " ventas@agencia.pe ", AGENCY_CONTACT_PHONE: "+51 (1) 234-5678", NEXT_PUBLIC_SITE_URL: "https://web.pe/peru/" });
    expect(await getAgencyConfig()).toEqual({
      contact: { whatsapp: null, email: "ventas@agencia.pe", phone: "+51 (1) 234-5678" },
      legalNotice: "Precios sujetos a cambio.", siteUrl: "https://web.pe/peru", timezone: "America/Lima",
    });
  });

  test("005 §11.2: timezone comes from the same settings row", async () => {
    await conn().update(settings).set({ timezone: "America/Bogota" });
    expect((await getAgencyConfig()).timezone).toBe("America/Bogota");
  });

  test.each([
    "javascript:alert(1)", "http://web.pe", "https://user:pw@web.pe", "https://web.pe/?a=1", "https://web.pe/#x", "//web.pe", "   ",
  ])("unsafe NEXT_PUBLIC_SITE_URL %j → no siteUrl nor shareUrl", async (url) => {
    env({ NEXT_PUBLIC_SITE_URL: url });
    expect((await getAgencyConfig()).siteUrl).toBeNull();
    expect((await getPublishedProgramDetail(10038))?.shareUrl).toBeNull();
  });

  test.each([
    ["a@b.pe?cc=x@y.pe", "123"], ["ventas@agencia.pe\r\nBcc: x@y.pe", "javascript:1"], ["<x@y.pe>", "+51 999 888 777 ext"],
  ])("unsafe email %j and phone %j → null", async (email, phone) => {
    env({ AGENCY_CONTACT_EMAIL: email, AGENCY_CONTACT_PHONE: phone });
    expect((await getAgencyConfig()).contact).toMatchObject({ email: null, phone: null });
  });

  test.each(["+51 1 234 5678\r\nX-Injected: 1", "+51 1 234\r\n5678", "+51 1 234\n5678", "+51\t1 234 5678", "+51 1 234 5678\n",
    "+51 1 234\u00a05678"])("multi-line, control-character or non-ASCII-space phone %j → null (R17, R22)", async (phone) => {
    env({ AGENCY_CONTACT_PHONE: phone });
    expect((await getAgencyConfig()).contact.phone).toBeNull();
  });
});
