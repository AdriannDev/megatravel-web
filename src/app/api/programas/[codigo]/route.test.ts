import { beforeAll, expect, test, vi } from "vitest";
import { getDb } from "../../../../db/client";
import { registerTestSchema } from "../../../../db/test-schema";
import { cruiseLines, departures, programListItems, programRates, programs, promotions, settings } from "../../../../db/schema";
import type { ProgramJson } from "../../../../lib/content/export";
import { GET } from "./route";

vi.mock("next/server", () => ({ connection: async () => {} }));

registerTestSchema();
const get = (codigo: string) => GET(new Request(`http://test/api/programas/${codigo}`), { params: Promise.resolve({ codigo }) });
let published = 0;
let draft = 0;

beforeAll(async () => {
  const db = getDb();
  await db.update(settings).set({ timezone: "America/Lima" });
  const [line] = await db.insert(cruiseLines).values({ name: "MSC <b>Cruceros</b>" }).returning();
  const [flash] = await db.insert(promotions)
    .values({ label: "Flash <i>Sale</i>", color: "#FF5420", startsOn: "2020-01-01", endsOn: "2099-12-31", style: "flash_sale" }).returning();
  const [program, other] = await db.insert(programs).values([
    {
      mtpeCode: 10001, title: "Europa <i>clásica</i>", days: 14, nights: 13, state: "publicado", cities: ["Roma", "París"], isCruise: true,
      notesKeepInMind: "<p>Llevar pasaporte</p>", notesConditions: "Edad < 12 o > 65", cruiseLineId: line.id,
      newBadgeEnabled: true, newBadgeLabel: "<b>Estreno</b>", newBadgeEndsOn: "2099-12-31", featuredPriority: 2,
    },
    { mtpeCode: 10002, title: "Borrador", days: 5, nights: 4 },
  ]).returning();
  [published, draft] = [program.mtpeCode, other.mtpeCode];
  await db.insert(departures).values([
    {
      programId: program.id, date: "2099-06-01", quotaVisible: true, quota: 8, priceDouble: "1899.50", state: "publicado",
      promotionId: flash.id,
    },
    { programId: program.id, date: "2099-07-01", quotaVisible: true, priceDouble: "999.00", state: "retirado" },
    { programId: program.id, date: "2020-01-01", quotaVisible: true, priceDouble: "500.00", state: "publicado" },
  ]);
  await db.insert(programListItems).values({ programId: program.id, kind: "incluye", body: "Vuelos <b>y</b> hoteles", position: 1 });
  await db.insert(programRates).values({ programId: program.id, label: "Doble", amount: "1899.50", position: 1 });
});

test("R15: a published program is typed JSON without HTML and with available departures only", async () => {
  const response = await get(String(published));
  const body: unknown = await response.json();
  // Typed as ProgramJson: a missing or extra key fails typecheck, and toStrictEqual compares every value.
  const expected: ProgramJson = {
    code: published, title: "Europa clásica", days: 14, nights: 13, zone: null, countries: [], categories: [], airlines: [],
    cities: ["Roma", "París"], isCruise: true, flightLabel: null, airRoute: null, featuredLabel: null, meganetUrl: null,
    cafeUrl: null, embedUrl: null, fromPrice: 1899.5,
    cruiseLine: "MSC Cruceros", newBadge: { label: "Estreno", endsOn: "2099-12-31" }, featuredPriority: 2,
    departures: [{
      date: "2099-06-01", returnDate: "2099-06-14", priceDouble: 1899.5, pricePrevious: null, quota: 8, lastSeats: false,
      promotion: { label: "Flash Sale", color: "#FF5420", style: "flash_sale" },
    }],
    rates: [{ label: "Doble", amount: 1899.5 }], supplements: [], itinerary: [], includes: ["Vuelos y hoteles"], excludes: [],
    requirements: [], conditions: [], hotels: [], optionalTours: [],
    notes: { keepInMind: "Llevar pasaporte", conditions: "Edad \uFF1C 12 o > 65" },
  };

  expect(response.status).toBe(200);
  expect(body).toStrictEqual({ data: expected });
  expect(JSON.stringify(body)).not.toContain("<");
  // RNF-04: no internal UUIDs nor origin.
  expect(JSON.stringify(body)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-|"origin"/i);
});

test("R15: a draft, an unknown code or a non-numeric code is 404", async () => {
  for (const codigo of [String(draft), "99999", "abc", "10001.5", "-1", "99999999999"]) {
    const response = await get(codigo);
    expect(response.status, codigo).toBe(404);
    expect(await response.json()).toEqual({ error: { code: "NOT_FOUND", details: [] } });
  }
});
