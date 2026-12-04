import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { getDb } from "../../../../db/client";
import { departures, programListItems, programRates, programs, settings } from "../../../../db/schema";
import type { ProgramJson } from "../../../../lib/content/export";
import { GET } from "./route";

vi.mock("next/server", () => ({ connection: async () => {} }));

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required for database tests");

// Own database, like the content tests: other files truncate tables in the shared one.
const dbName = `megatravel_test_export_${process.pid}`;
const server = drizzle({ connection: url });
const get = (codigo: string) => GET(new Request(`http://test/api/programas/${codigo}`), { params: Promise.resolve({ codigo }) });
let published = 0;
let draft = 0;

beforeAll(async () => {
  for (const statement of [`drop database if exists "${dbName}"`, `create database "${dbName}"`]) {
    await server.execute(sql.raw(statement));
  }
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(url), { pathname: `/${dbName}` }).href);
  const db = getDb();
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.update(settings).set({ timezone: "America/Lima" });
  const [program, other] = await db.insert(programs).values([
    {
      mtpeCode: 10001, title: "Europa <i>clásica</i>", days: 14, nights: 13, state: "publicado", cities: ["Roma", "París"], isCruise: true,
      notesKeepInMind: "<p>Llevar pasaporte</p>", notesConditions: "Edad < 12 o > 65",
    },
    { mtpeCode: 10002, title: "Borrador", days: 5, nights: 4 },
  ]).returning();
  [published, draft] = [program.mtpeCode, other.mtpeCode];
  await db.insert(departures).values([
    { programId: program.id, date: "2099-06-01", quotaVisible: true, quota: 8, priceDouble: "1899.50", state: "publicado" },
    { programId: program.id, date: "2099-07-01", quotaVisible: true, priceDouble: "999.00", state: "retirado" },
    { programId: program.id, date: "2020-01-01", quotaVisible: true, priceDouble: "500.00", state: "publicado" },
  ]);
  await db.insert(programListItems).values({ programId: program.id, kind: "incluye", body: "Vuelos <b>y</b> hoteles", position: 1 });
  await db.insert(programRates).values({ programId: program.id, label: "Doble", amount: "1899.50", position: 1 });
});

afterAll(async () => {
  await getDb().$client.end();
  vi.unstubAllEnvs();
  await server.execute(sql.raw(`drop database if exists "${dbName}"`));
  await server.$client.end();
});

test("R15: a published program is typed JSON without HTML and with available departures only", async () => {
  const response = await get(String(published));
  const body: unknown = await response.json();
  // Typed as ProgramJson: a missing or extra key fails typecheck, and toStrictEqual compares every value.
  const expected: ProgramJson = {
    code: published, title: "Europa clásica", days: 14, nights: 13, zone: null, countries: [], categories: [], airlines: [],
    cities: ["Roma", "París"], isCruise: true, flightLabel: null, airRoute: null, featuredLabel: null, meganetUrl: null,
    cafeUrl: null, embedUrl: null, fromPrice: 1899.5,
    departures: [
      { date: "2099-06-01", returnDate: "2099-06-14", priceDouble: 1899.5, pricePrevious: null, quota: 8, lastSeats: false, promotion: null },
    ],
    rates: [{ label: "Doble", amount: 1899.5 }], supplements: [], itinerary: [], includes: ["Vuelos y hoteles"], excludes: [],
    requirements: [], conditions: [], hotels: [], optionalTours: [],
    notes: { keepInMind: "Llevar pasaporte", conditions: "Edad \uFF1C 12 o > 65" },
  };

  expect(response.status).toBe(200);
  expect(body).toStrictEqual({ data: expected });
  expect(JSON.stringify(body)).not.toContain("<");
});

test("R15: a draft, an unknown code or a non-numeric code is 404", async () => {
  for (const codigo of [String(draft), "99999", "abc", "10001.5", "-1", "99999999999"]) {
    const response = await get(codigo);
    expect(response.status, codigo).toBe(404);
    expect(await response.json()).toEqual({ error: { code: "NOT_FOUND", details: [] } });
  }
});
