import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { cacheLife, cacheTag } from "next/cache";
import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { airlines, countries, departures, mediaAssets, optionalTours, programAirlines, programCountries, programDownloads, programMedia, programOptionalTours, programRelated, programs, programZones, promotions, settings, tourCatalog, zones } from "../../db/schema";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import { getAgencyConfig, getPublishedProgramDetail, parsePublicProgramCode } from "./public-detail";
import * as programExport from "./export";
import { getProgramDownloads } from "../media/downloads";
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

registerTestSchema();
// 2027-03-10 22:00 in Lima is already 2027-03-11 in UTC: "today" must come from settings.timezone, whatever TZ runs.
const NOW = new Date("2027-03-11T03:00:00Z");
const ENV = ["AGENCY_CONTACT_EMAIL", "AGENCY_CONTACT_PHONE", "NEXT_PUBLIC_SITE_URL"] as const;
const env = (values: Partial<Record<(typeof ENV)[number], string>> = {}) => {
  for (const name of ENV) vi.stubEnv(name, values[name] ?? "");
};

beforeAll(() => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
});

afterAll(() => vi.useRealTimers());

const conn = () => getDb();
const codesOf = async (code: number) => (await getPublishedProgramDetail(code))?.relatedPrograms.map((card) => card.program.code);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  env();
  await conn().execute(sql`truncate ${programs}, ${zones}, ${mediaAssets}, ${countries}, ${airlines}, ${tourCatalog}, ${promotions} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima", whatsapp: "+51 999 888 777", defaultConditions: [], legalNotice: "  ", generalTermsUrl: null });
  const [orient, asia, med] = await conn().insert(zones).values([{ name: "Medio Oriente" }, { name: "Asia" }, { name: "Mediterráneo" }]).returning();
  const common = { state: "publicado", days: 8, nights: 7 } as const;
  const rows = await conn().insert(programs).values([
    { ...common, mtpeCode: 10038, title: "Turquía y Grecia", origin: "Lima" },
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
    { ...common, mtpeCode: 20001, title: "Japón" },
    { ...common, mtpeCode: 20002, title: "Sin zona" },
  ]).returning();
  const id = Object.fromEntries(rows.map((row) => [row.mtpeCode, row.id]));
  await conn().insert(programZones).values(rows.filter((row) => row.mtpeCode !== 20002).map((row) => ({
    programId: row.id, zoneId: row.mtpeCode === 20001 ? asia.id : row.mtpeCode === 10043 ? med.id : orient.id, position: 1,
  })));
  await conn().insert(programZones).values({ programId: id[10038], zoneId: med.id, position: 2 });
  const sale = (code: number, date: string, quota = 10) =>
    ({ programId: id[code], date, priceDouble: "1000", retirementLeadDays: 2, quota, quotaVisible: true, state: "publicado" as const });
  await conn().insert(departures).values([
    sale(10038, "2027-03-13"), // cutoff 2027-03-11: still available in Lima, although UTC is already there
    sale(10039, "2027-05-01"), sale(10040, "2027-04-01"), sale(10041, "2027-04-01"), sale(10042, "2027-06-01"),
    sale(10043, "2027-07-01"), sale(30001, "2027-05-01"), sale(30002, "2027-05-01"), sale(30003, "2027-05-01", 0),
    sale(30004, "2027-03-11"), // cutoff 2027-03-09: gone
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
  test("024 R12: departures carry their promotion's identity and design", async () => {
    const db = conn();
    const [program] = await db.select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    const campaign = { name: "Campaña", label: "Escapadas", color: "#FF5420", style: "triple_incentivo", design: "san_valentin" } as const;
    const [{ id }] = await db.insert(promotions).values(campaign).returning();
    await db.update(departures).set({ promotionId: id }).where(eq(departures.programId, program.id));
    const detail = await getPublishedProgramDetail(10038);
    expect(detail?.program.departures[0].promotion).toEqual({ id, label: campaign.label, color: campaign.color,
      style: campaign.style, design: campaign.design });
  });
  test("006 B3: an effective conditions template enables the same automatic download in the editor and public detail", async () => {
    const db = conn();
    const [program] = await db.update(programs).set({ useGlobalConditions: true, legalNotice: "<p>Aviso propio</p>" })
      .where(eq(programs.mtpeCode, 10038)).returning();
    await db.update(settings).set({ defaultConditions: ["<p></p>", "Sin cambios"], legalNotice: "Aviso global" });
    await db.insert(programDownloads).values({ programId: program.id, kind: "word", mode: "auto" });

    const href = "/programas/10038/descargables/condiciones";
    expect((await getProgramDownloads(program.id, { resolveAvailability: true })).conditions)
      .toMatchObject({ kind: "conditions", mode: "auto", url: href, available: true });
    expect((await getPublishedProgramDetail(10038))?.downloads.conditionsUrl).toBe(href);
    const getSource = programExport.getAutomaticDocumentSource;
    expect(getSource).toBeTypeOf("function");
    expect(await getSource(10038, "conditions")).toMatchObject({ program: { conditions: ["", "Sin cambios"], legalNotice: "Aviso propio" } });
    expect(await getSource(10038, "word")).toMatchObject({ programVersion: program.version, program: { code: 10038 } });
    await db.update(settings).set({ defaultConditions: ["Pago anticipado"] });
    expect(await getSource(10038, "conditions")).toMatchObject({ program: { conditions: ["Pago anticipado"] } });
    expect(await getSource(10038, "pdf")).toBeNull();

    vi.setSystemTime(new Date("2027-03-12T04:59:59Z"));
    expect(await getSource(10038, "conditions")).not.toBeNull();
    vi.setSystemTime(new Date("2027-03-12T05:00:00Z"));
    expect(await getSource(10038, "conditions")).toBeNull();
    expect((await getProgramDownloads(program.id, { resolveAvailability: true })).conditions)
      .toMatchObject({ mode: "auto", url: null, available: false });
  });

  test("006 B3: explicit link overrides automatic conditions even without text", async () => {
    const db = conn();
    const [{ id }] = await db.select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    await db.insert(programDownloads).values({ programId: id, kind: "conditions", mode: "link", externalUrl: "https://example.com/condiciones" });
    expect((await getPublishedProgramDetail(10038))?.downloads.conditionsUrl).toBe("https://example.com/condiciones");
    expect(await programExport.getAutomaticDocumentSource(10038, "conditions")).toBeNull();
  });

  test("010 B5: the published detail returns only configured download links", async () => {
    const db = conn();
    const [{ id }] = await db.select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    await db.insert(programDownloads).values([
      { programId: id, kind: "word", mode: "upload", fileName: "programa.docx", bytes: 20,
        objectKey: `develop/descargables/${id}/00000000-0000-4000-8000-000000000001.docx`,
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
      { programId: id, kind: "social", mode: "link", externalUrl: "https://example.com/social" },
    ]);
    expect((await getPublishedProgramDetail(10038))?.downloads).toEqual({
      wordUrl: `https://media.test/develop/descargables/${id}/00000000-0000-4000-8000-000000000001.docx`,
      socialContentUrl: "https://example.com/social",
    });
    expect((await getPublishedProgramDetail(10039))?.downloads).toEqual({});
  });

  test("R16: a published program available today in the agency time zone loads without internal data", async () => {
    env({ NEXT_PUBLIC_SITE_URL: "https://bloqueosmegatravel.pe/" });
    const [row] = await conn().select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    await conn().update(programs).set({ updatedAt: new Date("2027-01-05T00:00:00Z") }).where(eq(programs.id, row.id));
    const lastModified = new Date("2027-02-12T00:00:00Z");
    await conn().update(departures).set({ updatedAt: lastModified }).where(eq(departures.programId, row.id));
    const detail = await getPublishedProgramDetail(10038);
    expect(detail?.program).toMatchObject({ code: 10038, title: "Turquía y Grecia", zones: ["Medio Oriente", "Mediterráneo"], origin: "Lima" });
    expect(detail?.program.departures.map((row) => row.date)).toEqual(["2027-03-13"]);
    expect(detail?.shareUrl).toBe("https://bloqueosmegatravel.pe/programas/10038-turquia-y-grecia");
    expect(detail?.lastModified).toEqual(lastModified);
    expect(JSON.stringify(detail)).not.toMatch(/"id"|"state"|"zoneId"|"position"|created_|updated_/);
  });

  test.each([[30001, "draft"], [30002, "retired"], [30003, "sold out"], [30004, "expired by retirementLeadDays"],
    [30005, "no departures"], [99999, "missing"]])("R16: %i (%s) → null", async (code) => {
    expect(await getPublishedProgramDetail(code)).toBeNull();
  });

  test("R18: manual related programs follow `position` and keep only available ones", async () => {
    expect(await codesOf(10039)).toEqual([10043, 10040]);
    expect(await codesOf(10040)).toEqual([]);
  });

  test("017 R8: automatic related programs share any zone and sort by next departure, then MTPE code", async () => {
    const detail = await getPublishedProgramDetail(10038);
    expect(detail?.relatedPrograms.map((card) => card.program.code)).toEqual([10040, 10041, 10039, 10042, 10043]);
    expect(detail?.relatedPrograms[0]).toMatchObject({
      departuresHref: "/programas/10040-jordania#salidas", detailHref: "/programas/10040-jordania", image: null,
    });
  });

  test("017 R8: both automatic and manual related programs stop after eight available cards", async () => {
    const db = conn();
    const [{ id: programId }] = await db.select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    const [{ id: zoneId }] = await db.select({ id: zones.id }).from(zones).where(eq(zones.name, "Mediterráneo"));
    const codes = Array.from({ length: 9 }, (_, index) => 11001 + index);
    const peers = await db.insert(programs).values(codes.map((mtpeCode) => ({ mtpeCode, title: "Viaje", state: "publicado" as const, days: 5, nights: 4 }))).returning();
    await db.insert(programZones).values(peers.map((peer) => ({ programId: peer.id, zoneId, position: 1 })));
    await db.insert(departures).values(peers.map((peer) => ({ programId: peer.id, date: "2027-08-01", priceDouble: "1000", quota: 10, quotaVisible: false, state: "publicado" as const })));
    expect(await codesOf(10038)).toEqual([10040, 10041, 10039, 10042, 10043, ...codes.slice(0, 3)]);
    await db.insert(programRelated).values(peers.map((peer, index) => ({ programId, relatedId: peer.id, position: peers.length - index })));
    expect(await codesOf(10038)).toEqual(codes.toReversed().slice(0, 8));
  });

  test("021 and 025 R4: detail resolves images for shared and own tours in order", async () => {
    const db = conn();
    const [{ id: programId }] = await db.select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    const flagKey = "develop/paises_banderas/tr.webp";
    const logoKey = "develop/aerolineas/tk.webp";
    const tourKey = "develop/tours_opcionales/bosforo.webp";
    const ownTourKey = "develop/tours_opcionales/sample.webp";
    const [grecia, turquia] = await db.insert(countries).values([
      { name: "Grecia", iso2: "GR" }, { name: "Turquía", iso2: "TR", flagKey },
    ]).returning();
    const [iberia, turkish] = await db.insert(airlines).values([
      { name: "Iberia", iata: "IB" }, { name: "Turkish Airlines", iata: "TK", logoKey, logoBg: "#f8fafc" },
    ]).returning();
    const [photo] = await db.insert(mediaAssets).values({ folder: "tours_opcionales", kind: "image", source: "r2", objectKey: tourKey,
      mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "b".repeat(64), title: "Tour", alt: "Bósforo" }).returning();
    const [ownPhoto] = await db.insert(mediaAssets).values({ folder: "tours_opcionales", kind: "image", source: "r2", objectKey: ownTourKey,
      mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "c".repeat(64), title: "Imagen de ejemplo" }).returning();
    const [tour] = await db.insert(tourCatalog).values({ name: "Bósforo", body: "Paseo <b>en barco</b>", amount: "49.50", city: "Estambul", mediaAssetId: photo.id }).returning();
    await db.insert(programCountries).values([turquia, grecia].map(({ id: targetId }) => ({ programId, targetId })));
    await db.insert(programAirlines).values([turkish, iberia].map(({ id: targetId }) => ({ programId, targetId })));
    await db.insert(programOptionalTours).values({ programId, tourId: tour.id, position: 1 });
    await db.insert(optionalTours).values([
      { programId, name: "Visita guiada", body: "Casco antiguo", position: 2, mediaAssetId: ownPhoto.id },
      { programId, name: "Visita libre", body: "Museo", position: 3 },
    ]);
    const generalTermsUrl = "https://example.com/terminos";
    await db.update(settings).set({ generalTermsUrl });

    const detail = await getPublishedProgramDetail(10038);
    expect(detail?.countries).toStrictEqual([
      { name: "Grecia", iso2: "GR", flagUrl: null }, { name: "Turquía", iso2: "TR", flagUrl: null },
    ]);
    expect(detail?.airlines).toStrictEqual([
      { name: "Iberia", iata: "IB", logoUrl: null, logoBg: null },
      { name: "Turkish Airlines", iata: "TK", logoUrl: `https://media.test/${logoKey}`, logoBg: "#f8fafc" },
    ]);
    const legacyTours = [
      { name: "Bósforo", body: "Paseo en barco", amount: 49.5 },
      { name: "Visita guiada", body: "Casco antiguo", amount: null },
      { name: "Visita libre", body: "Museo", amount: null },
    ];
    expect(detail?.optionalTours).toStrictEqual([
      { ...legacyTours[0], city: "Estambul", imageUrl: `https://media.test/${tourKey}` },
      { ...legacyTours[1], city: null, imageUrl: `https://media.test/${ownTourKey}` },
      { ...legacyTours[2], city: null, imageUrl: null },
    ]);
    expect(detail?.generalTermsUrl).toBe(generalTermsUrl);
    expect(detail?.program).toMatchObject({ countries: ["Grecia", "Turquía"], airlines: ["Iberia", "Turkish Airlines"], optionalTours: legacyTours });
    expect(detail?.program.optionalTours).toStrictEqual(legacyTours);
    expect((await getPublishedProgramDetail(10039))?.airlines).toStrictEqual([]);
  });

  test("R13: related cards carry their real card image from the snapshot, or null for the brand fallback", async () => {
    const cards = (await getPublishedProgramDetail(10038))?.relatedPrograms;
    expect(cards?.map((card) => [card.program.code, card.image])).toEqual([[10040, null], [10041, img("card")], [10039, null], [10042, null], [10043, null]]);
    expect(cards?.[0]).not.toHaveProperty("display");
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

  test("R2: passes the card to the detail as a last resort for the video cover", async () => {
    expect((await getPublishedProgramDetail(10041))?.media.cardImage).toEqual(img("card"));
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
    expect(await count(10038)).toBe(await count(20001));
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
    // 10043 departs 2027-03-13: its cutoff (2027-03-11) ends at midnight in Lima.
    await conn().update(departures).set({ date: "2027-03-13" })
      .where(eq(departures.programId, sql`(select id from ${programs} where ${programs.mtpeCode} = 10043)`));
    const before = new Date("2027-03-12T04:59:40Z"); // 23:59:40 on 2027-03-11 in Lima
    const after = new Date("2027-03-12T05:00:20Z"); // 00:00:20 on 2027-03-12 in Lima, 40 s later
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
    env({ AGENCY_CONTACT_EMAIL: " ventas@agencia.pe ", AGENCY_CONTACT_PHONE: "+51 (1) 234-5678", NEXT_PUBLIC_SITE_URL: "https://web.pe/" });
    expect(await getAgencyConfig()).toEqual({
      contact: { whatsapp: null, email: "ventas@agencia.pe", phone: "+51 (1) 234-5678" },
      legalNotice: "Precios sujetos a cambio.", siteUrl: "https://web.pe", timezone: "America/Lima",
    });
  });

  test("005 §11.2: timezone comes from the same settings row", async () => {
    await conn().update(settings).set({ timezone: "America/Bogota" });
    expect((await getAgencyConfig()).timezone).toBe("America/Bogota");
  });

  test.each([
    "javascript:alert(1)", "http://web.pe", "https://user:pw@web.pe", "https://web.pe/?a=1", "https://web.pe/#x", "https://web.pe/peru", "//web.pe", "   ",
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
