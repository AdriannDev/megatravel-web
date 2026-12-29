import { cacheLife, cacheTag, updateTag } from "next/cache";
import { afterEach, describe, expect, test, vi } from "vitest";
import { clearDownloadAction, saveProgramMediaSlotAction, setDownloadLinkAction } from "../../app/admin/medios/actions";
import { getDb } from "../../db/client";
import { departures, mediaAssets, programDownloads, programListItems, programMedia, programOptionalTours, programs, settings, tourCatalog, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { PUBLIC_CATALOG_TAG, programTag } from "./cache";
import type { ProgramJson, PublicPromotion } from "./export";
import { PROGRAMS_API_SECTIONS, loadProgramsApiDetail, loadProgramsApiSummaries, projectProgramsApiDetail, projectProgramsApiSummary } from "./programs-api-data";
import { listPublishedCatalog } from "./public-catalog";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn(), updateTag: vi.fn() }));
const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }));
vi.mock("../auth/dal", () => ({ requireRole }));

const origin = "https://catalog.example";
const stamp = new Date("2030-01-01T12:30:00.123Z");
const promotion: PublicPromotion = {
  id: "00000000-0000-4000-8000-000000000001", label: "Promo sintética", color: "#112233", style: "triple_incentivo", design: "generica",
};
const program: ProgramJson = {
  code: 42, title: "Viaje sintético", days: 3, nights: 2, tier: "plus", zones: ["Zona"], countries: [], airlines: [], cities: [],
  destination: null, origin: null, flightLabel: "Vuelo incluido", airRoute: null, bookingUrl: null, descriptionUrl: null, embedUrl: null,
  reel: { url: "https://reel.example/42", caption: null }, fromPrice: 88, cruiseLine: null,
  newBadge: { label: "Nuevo", endsOn: null }, cornerPromotion: promotion, cardPromotions: [promotion],
  departures: [{ date: "2030-01-03", returnDate: "2030-01-05", retirementDate: "2030-01-02", priceDouble: 88,
    pricePrevious: null, priceCondition: "Doble", priority: null, quota: null, lastSeats: false, promotion }],
  rates: [{ label: "Doble", amount: 88 }], supplements: [{ label: "Extra", amount: 10 }],
  itinerary: [{ day: 1, title: "Día sintético", body: "Texto sintético" }], includes: [], excludes: [], requirements: [], conditions: [],
  hotels: [{ country: "País", city: "Ciudad", hotel: "Hotel", category: "Categoría" }],
  optionalTours: [{ name: "Tour del snapshot", body: "Texto sintético", amount: 99 }],
  hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: null, relatedSubtitle: null,
};

test("projects the web title, MTPE, price and saved timestamp", () => {
  expect(projectProgramsApiSummary({ program, words: [] }, origin)).toBeNull();
  expect(projectProgramsApiSummary({ program, words: [], lastModified: stamp }, origin)).toEqual({
    code: 42, title: "Viaje sintético", canonicalUrl: `${origin}/programas/42-viaje-sintetico`, lastModified: stamp.toISOString(), fromPrice: 88,
  });
});

test("only emits the exact full v1 keys, including nested objects", () => {
  const summary = projectProgramsApiSummary({ program, words: [], lastModified: stamp }, origin)!;
  const image = { url: "https://media.example/stored.webp", alt: "Alt sintético", id: "private-image" };
  const tour = { name: "Tour sintético", body: "Texto sintético", city: "Ciudad", amount: null, imageUrl: image.url, id: "private-tour" };
  const detail = projectProgramsApiDetail(summary, { ...program,
    reel: { ...program.reel!, ...{ id: "private-reel" } },
    departures: program.departures.map((departure) => ({ ...departure, id: "private-departure" })),
    rates: program.rates.map((rate) => ({ ...rate, id: "private-rate" })),
  }, PROGRAMS_API_SECTIONS, { media: { coverImage: image, gallery: [image], itineraryPhotos: [{ ...image, caption: "Pie" }] },
    optionalTours: [tour], documents: { wordUrl: null, pdfUrl: null, conditionsUrl: null, socialContentUrl: null } });
  expect(Object.keys(detail)).toEqual([
    "code", "title", "canonicalUrl", "lastModified", "fromPrice", "days", "nights", "tier", "zones", "countries", "airlines", "cities",
    "flightLabel", "destination", "origin", "airRoute", "bookingUrl", "descriptionUrl", "embedUrl", "cruiseLine", "relatedSubtitle",
    "reel", "newBadge", "cornerPromotion", "cardPromotions", "departures", "rates", "supplements", "rateNotes", "supplementNotes",
    "itinerary", "includes", "excludes", "requirements", "conditions", "legalNotice", "hotels", "hotelNotes", "optionalTours",
    "coverImage", "gallery", "itineraryPhotos", "documents",
  ]);
  const keyList = Object.fromEntries(Object.entries(detail).flatMap(([field, value]) => {
    const object = Array.isArray(value) ? value[0] : value;
    return object && typeof object === "object" ? [[field, Object.keys(object)]] : [];
  }));
  expect(keyList).toEqual({
    reel: ["url", "caption"], newBadge: ["label", "endsOn"], cornerPromotion: ["label", "color", "style", "design"],
    cardPromotions: ["label", "color", "style", "design"],
    departures: ["date", "returnDate", "retirementDate", "priceDouble", "pricePrevious", "priceCondition", "priority", "quota", "lastSeats", "promotion"],
    rates: ["label", "amount"], supplements: ["label", "amount"], itinerary: ["day", "title", "body"],
    hotels: ["country", "city", "hotel", "category"], optionalTours: ["name", "body", "amount", "city", "imageUrl"],
    coverImage: ["url", "alt"], gallery: ["url", "alt"], itineraryPhotos: ["url", "alt", "caption"],
    documents: ["wordUrl", "pdfUrl", "socialContentUrl", "conditionsUrl"],
  });
  expect(detail.departures?.[0].quota).toBeNull();
  expect(Object.keys(detail.departures?.[0].promotion ?? {})).toEqual(["label", "color", "style", "design"]);
  expect(detail.optionalTours?.[0].name).toBe(tour.name);
});

test("projects only the selected sections and retains the common fields", () => {
  const summary = projectProgramsApiSummary({ program, words: [], lastModified: stamp }, origin)!;
  expect(projectProgramsApiDetail(summary, program, ["itinerario", "precios"], {})).toEqual({
    ...summary, rates: program.rates, supplements: program.supplements, rateNotes: [], supplementNotes: [], itinerary: program.itinerary,
  });
});

describe("programs API public read models", () => {
  registerTestSchema();
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("shares catalog eligibility and receives the media and downloads CMS invalidations", async () => {
    vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.example");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2030-01-03T04:59:59.999Z"));
    const db = getDb();
    await db.update(settings).set({ timezone: "America/Lima" });
    const [actor] = await db.insert(users).values({
      role: "producto", email: "actor@example.invalid",
      passwordHash: `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`,
    }).returning({ id: users.id });
    requireRole.mockResolvedValue({ userId: actor.id, role: "producto" });
    const [mixed, cutoff, draft, withdrawn, soldOut] = await db.insert(programs).values(([
      { mtpeCode: 42, state: "publicado" }, { mtpeCode: 43, state: "publicado" }, { mtpeCode: 44, state: "borrador" },
      { mtpeCode: 45, state: "retirado" }, { mtpeCode: 46, state: "publicado" },
    ] as const).map((row) => ({ title: "Viaje sintético", days: 3, nights: 2, updatedAt: stamp, useGlobalConditions: false, ...row }))).returning();
    const later = new Date("2030-01-02T10:00:00.456Z");
    await db.insert(departures).values([
      { programId: mixed.id, date: "2030-01-03", retirementLeadDays: 1, priceDouble: "88", quotaVisible: false, updatedAt: later },
      { programId: mixed.id, date: "2030-01-07", priceDouble: "100" },
      { programId: mixed.id, date: "2030-01-01", priceDouble: "1" },
      { programId: cutoff.id, date: "2030-01-03", retirementLeadDays: 1, priceDouble: "90" },
      { programId: draft.id, date: "2030-01-07", priceDouble: "90" }, { programId: withdrawn.id, date: "2030-01-07", priceDouble: "90" },
      { programId: soldOut.id, date: "2030-01-07", priceDouble: "90", quota: 0 },
    ].map((row) => ({ state: "publicado" as const, retirementLeadDays: 0, quota: 5, quotaVisible: true, updatedAt: stamp, ...row })));
    const [card, gallery, tourImage, passenger] = await db.insert(mediaAssets).values(([
      { folder: "programas", objectKey: "test/programas/card.webp", alt: "Portada" },
      { folder: "programas", objectKey: "test/programas/gallery.webp", alt: "Galería" },
      { folder: "tours_opcionales", objectKey: "test/tours_opcionales/tour.webp", alt: "Tour" },
      { folder: "experiencias_pasajeros", objectKey: "test/experiencias_pasajeros/passenger.webp", alt: "Pasajero" },
    ] as const).map((row) => ({ ...row, kind: "image" as const,
      source: "r2" as const, mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "a".repeat(64), title: row.alt }))).returning();
    const [tour] = await db.insert(tourCatalog).values({
      name: "Tour <b>sintético</b>", body: "Texto sintético", amount: "10.50", city: "Ciudad", mediaAssetId: tourImage.id,
    }).returning();
    await db.insert(programOptionalTours).values({ programId: mixed.id, tourId: tour.id, position: 0 });
    await db.insert(programMedia).values([
      { programId: mixed.id, slot: "card", mediaAssetId: card.id, position: 0 },
      { programId: mixed.id, slot: "itinerary", mediaAssetId: gallery.id, position: 0, caption: "Pie" },
      { programId: mixed.id, slot: "passenger", mediaAssetId: passenger.id, position: 0 },
    ]);
    await db.insert(programListItems).values({ programId: mixed.id, kind: "condicion", body: "Condición sintética", position: 0 });
    await db.insert(programDownloads).values([
      { programId: mixed.id, kind: "word", mode: "auto" },
      { programId: mixed.id, kind: "pdf", mode: "upload", bytes: 10, mimeType: "application/pdf", fileName: "synthetic.pdf",
        objectKey: `test/descargables/${mixed.id}/00000000-0000-4000-8000-000000000002.pdf` },
      { programId: mixed.id, kind: "social", mode: "link", externalUrl: "https://portal.example/social" },
    ]);

    const summaries = await loadProgramsApiSummaries(origin);
    expect(summaries?.map(({ code }) => code)).toEqual([42, 43]);
    expect(summaries?.[0]).toMatchObject({ fromPrice: 88, lastModified: later.toISOString() });
    expect(JSON.stringify(summaries)).not.toContain("https://portal.example/social");
    const detail = await loadProgramsApiDetail(42, origin, PROGRAMS_API_SECTIONS);
    expect(detail).toMatchObject({ status: 200, detail: { ...summaries?.[0],
      departures: [{ priceDouble: 88, quota: null, retirementDate: "2030-01-02" }, { priceDouble: 100 }],
      coverImage: { url: "https://media.example/test/programas/card.webp", alt: "Portada" },
      itineraryPhotos: [{ url: "https://media.example/test/programas/gallery.webp", alt: "Galería", caption: "Pie" }],
      optionalTours: [{ name: "Tour sintético", body: "Texto sintético", amount: 10.5, city: "Ciudad",
        imageUrl: "https://media.example/test/tours_opcionales/tour.webp" }],
      documents: { wordUrl: `${origin}/programas/42/descargables/word`, pdfUrl: null, socialContentUrl: "https://portal.example/social",
        conditionsUrl: `${origin}/programas/42/descargables/condiciones` },
    } });
    expect(JSON.stringify(detail).split("https://portal.example/social")).toHaveLength(2);
    expect(JSON.stringify(detail)).not.toMatch(/passenger|private|synthetic\.pdf/);
    expect(JSON.stringify(detail)).not.toContain(mixed.id);
    expect(cacheTag).toHaveBeenCalledWith(PUBLIC_CATALOG_TAG, programTag(42));
    expect(cacheLife).toHaveBeenCalledWith({ stale: 30, revalidate: 60, expire: 60 });

    vi.setSystemTime(new Date("2030-01-03T05:00:00.000Z"));
    expect(await loadProgramsApiDetail(42, origin, ["salidas"])).toMatchObject({ status: 200, detail: {
      departures: [{ priceDouble: 100 }], lastModified: stamp.toISOString(), fromPrice: 100,
    } });
    expect((await loadProgramsApiSummaries(origin))?.map(({ code }) => code)).toEqual([42]);
    expect(await loadProgramsApiDetail(43, origin, PROGRAMS_API_SECTIONS)).toEqual({ status: 404 });

    vi.mocked(updateTag).mockClear();
    expect(await saveProgramMediaSlotAction({ programId: mixed.id, version: mixed.version, slot: "hero", items: [{ mediaAssetId: gallery.id }] }))
      .toEqual({ version: mixed.version + 1 });
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(PUBLIC_CATALOG_TAG);
    vi.mocked(updateTag).mockClear();
    const social = { programId: mixed.id, kind: "social", url: "https://portal.example/new" };
    expect(await setDownloadLinkAction({ ...social, version: mixed.version + 1 }))
      .toMatchObject({ version: mixed.version + 2, url: social.url });
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(PUBLIC_CATALOG_TAG);

    expect(await loadProgramsApiDetail(42, origin, ["medios", "documentos"])).toMatchObject({ status: 200, detail: {
      coverImage: { url: "https://media.example/test/programas/gallery.webp", alt: "Galería" },
      documents: { socialContentUrl: "https://portal.example/new" },
    } });

    expect(await listPublishedCatalog({})).toHaveProperty("cardContentPortalUrls", { 42: social.url });
    vi.mocked(updateTag).mockClear();
    expect(await clearDownloadAction({ programId: mixed.id, kind: "social", version: mixed.version + 2 }))
      .toEqual({ version: mixed.version + 3 });
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(PUBLIC_CATALOG_TAG);
    expect(await listPublishedCatalog({})).toHaveProperty("cardContentPortalUrls", {});

    vi.mocked(updateTag).mockClear();
    expect(await setDownloadLinkAction({ ...social, version: mixed.version + 3 }))
      .toMatchObject({ version: mixed.version + 4, url: social.url });
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(PUBLIC_CATALOG_TAG);
    expect(await listPublishedCatalog({})).toHaveProperty("cardContentPortalUrls", { 42: social.url });
  });
});
