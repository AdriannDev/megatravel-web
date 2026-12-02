import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, expect, expectTypeOf, test, vi } from "vitest";
import { getDb } from "../../../../db/client";
import { departures, programListItems, programs, settings } from "../../../../db/schema";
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
    { title: "Europa <i>clásica</i>", days: 14, nights: 13, state: "publicado", cities: ["Roma", "París"] },
    { title: "Borrador", days: 5, nights: 4 },
  ]).returning();
  [published, draft] = [program.mtpeCode, other.mtpeCode];
  await db.insert(departures).values([
    { programId: program.id, date: "2099-06-01", quotaVisible: true, quota: 8, priceDouble: "1899.50", state: "publicado" },
    { programId: program.id, date: "2099-07-01", quotaVisible: true, priceDouble: "999.00", state: "retirado" },
    { programId: program.id, date: "2020-01-01", quotaVisible: true, priceDouble: "500.00", state: "publicado" },
  ]);
  await db.insert(programListItems).values({ programId: program.id, kind: "incluye", body: "Vuelos <b>y</b> hoteles", position: 1 });
});

afterAll(async () => {
  await getDb().$client.end();
  vi.unstubAllEnvs();
  await server.execute(sql.raw(`drop database if exists "${dbName}"`));
  await server.$client.end();
});

test("R15: a published program is typed JSON without HTML and with available departures only", async () => {
  const response = await get(String(published));
  const body: { data: ProgramJson } = await response.json();

  expect(response.status).toBe(200);
  expectTypeOf(body.data).toEqualTypeOf<ProgramJson>();
  expect(body.data).toMatchObject({
    code: published, title: "Europa clásica", days: 14, nights: 13, zone: null, countries: [], cities: ["Roma", "París"],
    fromPrice: 1899.5, includes: ["Vuelos y hoteles"], excludes: [], itinerary: [],
    departures: [
      { date: "2099-06-01", returnDate: "2099-06-14", priceDouble: 1899.5, pricePrevious: null, quota: 8, lastSeats: false, promotion: null },
    ],
  });
  expect(Object.keys(body.data).sort()).toEqual([
    "airRoute", "airlines", "cafeUrl", "categories", "cities", "code", "conditions", "countries", "days", "departures",
    "embedUrl", "excludes", "featuredLabel", "flightLabel", "fromPrice", "hotels", "includes", "isCruise", "itinerary",
    "meganetUrl", "nights", "notes", "optionalTours", "rates", "requirements", "supplements", "title", "zone",
  ]);
  expect(JSON.stringify(body)).not.toContain("<");
});

test("R15: a draft, an unknown code or a non-numeric code is 404", async () => {
  for (const codigo of [String(draft), "99999", "abc", "10001.5", "-1", "99999999999"]) {
    const response = await get(codigo);
    expect(response.status, codigo).toBe(404);
    expect(await response.json()).toEqual({ error: { code: "NOT_FOUND", details: [] } });
  }
});
