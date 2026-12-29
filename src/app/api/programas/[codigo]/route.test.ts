import { beforeAll, expect, test, vi } from "vitest";
import { getDb } from "../../../../db/client";
import { registerTestSchema } from "../../../../db/test-schema";
import {
  airlines, categories, countries, cruiseLines, departures, destinations, programAirlines, programCardPromotions, programCountries,
  programDownloads, programHotels, programListItems, programOptionalTours, programRates, programs, programZones, promotions, settings, tourCatalog, zones,
} from "../../../../db/schema";
import type { ProgramJson } from "../../../../lib/content/export";
import { GET } from "./route";

vi.mock("next/server", () => ({ connection: async () => {} }));

registerTestSchema();
const get = (codigo: string) => GET(new Request(`http://test/api/programas/${codigo}`), { params: Promise.resolve({ codigo }) });
let published = 0;
let draft = 0;
const flashId = "00000000-0000-4000-8000-000000000001";

beforeAll(async () => {
  const db = getDb();
  await db.update(settings).set({ timezone: "America/Lima", generalTermsUrl: "https://example.com/terminos",
    defaultConditions: ["Edad < 12 o > 65"], legalNotice: "<b>Aviso</b> general" });
  const [line] = await db.insert(cruiseLines).values({ name: "MSC <b>Cruceros</b>" }).returning();
  const [destination] = await db.insert(destinations).values({ name: "Roma" }).returning();
  const [category] = await db.insert(categories).values({ name: "Circuitos" }).returning();
  const [europe, med] = await db.insert(zones).values([{ name: "Europa" }, { name: "Mediterráneo" }]).returning();
  const [flash] = await db.insert(promotions)
    .values({ id: flashId, name: "Nombre interno", label: "Flash <i>Sale</i>", color: "#FF5420", style: "flash_sale", design: "fiestas_patrias" }).returning();
  const [program, other] = await db.insert(programs).values([
    {
      mtpeCode: 10001, title: "Europa <i>clásica</i>", days: 14, nights: 13, state: "publicado", cities: ["Roma", "París"],
      destinationId: destination.id, categoryId: category.id, destination: "Villa Ámbar", flightLabelTyped: "Vuelo incluido",
      tier: "plus", flightLabel: "Texto anterior", origin: "Lima", hotelNotes: ["<p>Llevar pasaporte</p>"],
      bookingUrl: "https://example.com/reservar", descriptionUrl: "https://example.com/descriptivo", cruiseLineId: line.id,
      newBadgeEnabled: true, newBadgeLabel: "<b>Estreno</b>", newBadgeEndsOn: "2099-12-31",
    },
    { mtpeCode: 10002, title: "Borrador", days: 5, nights: 4 },
  ]).returning();
  [published, draft] = [program.mtpeCode, other.mtpeCode];
  await db.insert(programDownloads).values({
    programId: program.id, kind: "social", mode: "link", externalUrl: "https://portal.example/10001",
  });
  await db.insert(programZones).values([
    { programId: program.id, zoneId: med.id, position: 2 }, { programId: program.id, zoneId: europe.id, position: 1 },
  ]);
  const [italy] = await db.insert(countries).values({ name: "Italia", iso2: "IT" }).returning();
  const [iberia] = await db.insert(airlines).values({ name: "Iberia", iata: "IB" }).returning();
  const [tour] = await db.insert(tourCatalog).values({ name: "Visita guiada", body: "Casco antiguo", amount: "25", city: "Roma" }).returning();
  await db.insert(programCountries).values({ programId: program.id, targetId: italy.id });
  await db.insert(programAirlines).values({ programId: program.id, targetId: iberia.id });
  await db.insert(programHotels).values({ programId: program.id, country: "Italia", city: "Roma", hotel: "Hotel Ámbar", hotelCategory: "<b>Superior</b>", position: 1 });
  await db.insert(programOptionalTours).values({ programId: program.id, tourId: tour.id, position: 1 });
  await db.insert(programCardPromotions).values({ programId: program.id, promotionId: flash.id, position: 1 });
  await db.insert(departures).values([
    {
      programId: program.id, date: "2099-06-01", quotaVisible: true, quota: 8, priceDouble: "1899.50", state: "publicado",
      promotionId: flash.id, priority: 2, retirementLeadDays: 2, priceCondition: "En habitación doble",
    },
    { programId: program.id, date: "2099-07-01", quotaVisible: true, priceDouble: "999.00", state: "retirado" },
    { programId: program.id, date: "2020-01-01", quotaVisible: true, priceDouble: "500.00", state: "publicado" },
  ]);
  await db.insert(programListItems).values([
    { programId: program.id, kind: "incluye", body: "Vuelos <b>y</b> hoteles", position: 1 },
    { programId: program.id, kind: "condicion", body: "Condición local", position: 1 },
  ]);
  await db.insert(programRates).values({ programId: program.id, label: "Doble", amount: "1899.50", position: 1 });
});

test("publishes the free destination, typed flight label and optional program tier", async () => {
  const response = await get(String(published));
  const body: unknown = await response.json();
  const flash = { id: flashId, label: "Flash Sale", color: "#FF5420", style: "flash_sale", design: "fiestas_patrias" } as const;
  // Typed as ProgramJson: a missing or extra key fails typecheck, and toStrictEqual compares every value.
  const expected: ProgramJson = {
    code: published, title: "Europa clásica", days: 14, nights: 13, zones: ["Europa", "Mediterráneo"],
    destination: "Villa Ámbar", origin: "Lima", countries: ["Italia"], airlines: ["Iberia"], cities: ["Roma", "París"],
    optionalTours: [{ name: "Visita guiada", body: "Casco antiguo", amount: 25 }],
    tier: "plus", flightLabel: "Vuelo incluido", airRoute: null, bookingUrl: "https://example.com/reservar",
    descriptionUrl: "https://example.com/descriptivo", embedUrl: null, reel: null, fromPrice: 1899.5,
    cruiseLine: "MSC Cruceros", newBadge: { label: "Estreno", endsOn: "2099-12-31" }, cornerPromotion: flash,
    departures: [{
      date: "2099-06-01", returnDate: "2099-06-14", priceDouble: 1899.5, pricePrevious: null, quota: 8, lastSeats: false,
      priceCondition: "En habitación doble", priority: 2, retirementDate: "2099-05-30",
      promotion: flash,
    }],
    rates: [{ label: "Doble", amount: 1899.5 }], supplements: [], itinerary: [], includes: ["Vuelos y hoteles"], excludes: [],
    requirements: [], conditions: ["Edad \uFF1C 12 o > 65"],
    hotels: [{ country: "Italia", city: "Roma", hotel: "Hotel Ámbar", category: "Superior" }],
    hotelNotes: ["Llevar pasaporte"], rateNotes: [], supplementNotes: [], legalNotice: "Aviso general", relatedSubtitle: null,
    cardPromotions: [flash],
  };

  expect(response.status).toBe(200);
  expect(body).toStrictEqual({ data: expected });
  expect(JSON.stringify(body)).not.toContain("<");
  expect(JSON.stringify(body).replaceAll(flashId, "")).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/i);
});

test("R15: a draft, an unknown code or a non-numeric code is 404", async () => {
  for (const codigo of [String(draft), "99999", "abc", "10001.5", "-1", "99999999999"]) {
    const response = await get(codigo);
    expect(response.status, codigo).toBe(404);
    expect(await response.json()).toEqual({ error: { code: "NOT_FOUND", details: [] } });
  }
});
