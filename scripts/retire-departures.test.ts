import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { asc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, expect, test } from "vitest";
import { departures, programs, settings, stateChanges } from "../src/db/schema";
import { addDays, todayIn } from "../src/lib/content/time";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is required for database tests");
}

// Own throwaway database: other test files truncate catalog tables on TEST_DATABASE_URL in parallel.
const dbName = `retire_departures_${randomBytes(6).toString("hex")}`;
const dbUrl = new URL(testDatabaseUrl);
dbUrl.pathname = `/${dbName}`;

const server = drizzle(testDatabaseUrl);
const db = drizzle(dbUrl.href);
// `drop … with (force)` in afterAll may kill a pooled connection that is still closing (57P01).
db.$client.on("error", () => {});
// A zone far from UTC, so a run that compared against the server date would show up.
const TIMEZONE = "Pacific/Kiritimati";

beforeAll(async () => {
  await server.execute(sql.raw(`create database "${dbName}"`));
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.update(settings).set({ timezone: TIMEZONE });
});

afterAll(async () => {
  await db.$client.end();
  await server.execute(sql.raw(`drop database if exists "${dbName}" with (force)`));
  await server.$client.end();
});

type Run = { code: number; stdout: string; stderr: string };

// One fixed instant for seeding, the CLI and the assertions (only `time.ts` reads the real clock).
// 12:00 UTC is already the next day in Kiritimati (UTC+14), so a run that used the UTC date would
// retire a different set. The child gets it through a preload that only replaces `Date`.
const NOW = Date.UTC(2026, 5, 15, 12, 0, 0);
const TODAY = todayIn(TIMEZONE, new Date(NOW));
const UTC_DAY = "2026-06-15";
const fixedClock = encodeURIComponent(
  `const R=Date;class D extends R{constructor(...a){a.length?super(...a):super(${NOW})}static now(){return ${NOW}}}globalThis.Date=D;`,
);
const NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --import=data:text/javascript,${fixedClock}`.trim();

function retireDepartures(databaseUrl = dbUrl.href) {
  return new Promise<Run>((resolve) => {
    execFile(
      "npm",
      ["run", "--silent", "retire:departures"],
      { env: { ...process.env, DATABASE_URL: databaseUrl, NODE_OPTIONS } },
      (error, stdout, stderr) => resolve({ code: error ? Number(error.code) : 0, stdout, stderr }),
    );
  });
}

type State = "borrador" | "publicado" | "retirado";

let mtpeCode = 10000;
async function program(title: string, state: State, retirementLeadDays = 0) {
  const [row] = await db
    .insert(programs)
    .values({ mtpeCode: ++mtpeCode, title, state, days: 5, nights: 4, retirementLeadDays })
    .returning({ id: programs.id });
  return row.id;
}

async function departure(programId: string, offsetDays: number, state: State, quota: number | null = null) {
  const date = addDays(TODAY, offsetDays);
  const [row] = await db
    .insert(departures)
    .values({ programId, date, state, quota, quotaVisible: false, priceDouble: "1000.00" })
    .returning({ id: departures.id });
  return row.id;
}

const snapshot = async () => ({
  programs: await db.select().from(programs).orderBy(asc(programs.id)),
  departures: await db.select().from(departures).orderBy(asc(departures.id)),
  stateChanges: await db.select().from(stateChanges).orderBy(asc(stateChanges.id)),
});

const stateOf = (rows: { id: string; state: State }[], id: string) => rows.find((r) => r.id === id)?.state;

test("retires expired departures and programs without available departures, logs them, deletes nothing and is idempotent", async () => {
  expect(TODAY).toBe(addDays(UTC_DAY, 1));
  // Lead 3 days: the cutoff of a departure in 3 days is today, so it is no longer available.
  const kept = await program("Con salida disponible", "publicado", 3);
  const keptFuture = await departure(kept, 4, "publicado");
  const keptAtCutoff = await departure(kept, 3, "publicado");
  const keptPast = await departure(kept, -10, "publicado");
  const keptDraft = await departure(kept, -10, "borrador");
  const keptRetired = await departure(kept, -10, "retirado");

  const expired = await program("Todas vencidas", "publicado");
  const expiredToday = await departure(expired, 0, "publicado");
  const expiredPast = await departure(expired, -3, "publicado");

  // Quota 0 hides the departure but does not retire it; the program has no available departure.
  const soldOut = await program("Sin cupo", "publicado");
  const soldOutDeparture = await departure(soldOut, 30, "publicado", 0);

  const empty = await program("Sin salidas", "publicado");
  const draft = await program("Borrador", "borrador");
  const draftPast = await departure(draft, -5, "publicado");
  const draftFuture = await departure(draft, 10, "publicado");
  const retiredProgram = await program("Retirado", "retirado");
  const retiredProgramPast = await departure(retiredProgram, -1, "publicado");

  const before = await snapshot();
  const first = await retireDepartures();

  expect(first).toMatchObject({ code: 0, stderr: "" });
  expect(first.stdout).toBe(`retire:departures today=${TODAY} departures=6 programs=3\n`);
  const after = await snapshot();

  // Nothing deleted, nothing but state and version changed.
  expect(after.programs).toHaveLength(before.programs.length);
  expect(after.departures).toHaveLength(before.departures.length);
  const strip = (row: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(row).filter(([key]) => !["state", "version", "updatedAt"].includes(key)));
  expect(after.programs.map(strip)).toEqual(before.programs.map(strip));
  expect(after.departures.map(strip)).toEqual(before.departures.map(strip));

  expect(stateOf(after.departures, keptFuture)).toBe("publicado");
  expect(stateOf(after.departures, keptAtCutoff)).toBe("retirado");
  expect(stateOf(after.departures, keptPast)).toBe("retirado");
  expect(stateOf(after.departures, keptDraft)).toBe("borrador");
  expect(stateOf(after.departures, keptRetired)).toBe("retirado");
  expect(stateOf(after.departures, expiredToday)).toBe("retirado");
  expect(stateOf(after.departures, expiredPast)).toBe("retirado");
  expect(stateOf(after.departures, soldOutDeparture)).toBe("publicado");
  // R5 retires published departures by date whatever the program's state.
  expect(stateOf(after.departures, draftPast)).toBe("retirado");
  expect(stateOf(after.departures, draftFuture)).toBe("publicado");
  expect(stateOf(after.departures, retiredProgramPast)).toBe("retirado");

  expect(stateOf(after.programs, kept)).toBe("publicado");
  expect(stateOf(after.programs, expired)).toBe("retirado");
  expect(stateOf(after.programs, soldOut)).toBe("retirado");
  expect(stateOf(after.programs, empty)).toBe("retirado");
  expect(stateOf(after.programs, draft)).toBe("borrador");
  expect(stateOf(after.programs, retiredProgram)).toBe("retirado");

  expect(after.programs.find((p) => p.id === expired)?.version).toBe(2);
  expect(after.programs.find((p) => p.id === kept)?.version).toBe(1);

  const logged = after.stateChanges.map(({ entity, entityId, fromState, toState, source, actor, reason }) => ({
    entity, entityId, fromState, toState, source, actor, reason,
  }));
  const row = (entity: "program" | "departure", entityId: string, reason: string) => ({
    entity, entityId, fromState: "publicado", toState: "retirado", source: "automatico", actor: "retire-departures", reason,
  });
  expect(logged).toHaveLength(9);
  expect(logged).toEqual(
    expect.arrayContaining([
      row("departure", keptAtCutoff, "fecha_retiro"),
      row("departure", keptPast, "fecha_retiro"),
      row("departure", expiredToday, "fecha_retiro"),
      row("departure", expiredPast, "fecha_retiro"),
      row("departure", draftPast, "fecha_retiro"),
      row("departure", retiredProgramPast, "fecha_retiro"),
      row("program", expired, "sin_salidas_disponibles"),
      row("program", soldOut, "sin_salidas_disponibles"),
      row("program", empty, "sin_salidas_disponibles"),
    ]),
  );

  const second = await retireDepartures();

  expect(second).toMatchObject({ code: 0, stderr: "" });
  expect(second.stdout).toBe(`retire:departures today=${TODAY} departures=0 programs=0\n`);
  expect(await snapshot()).toEqual(after);
}, 30_000);

test("exits with 1 and only an error code when the database fails", async () => {
  const missing = new URL(dbUrl.href);
  missing.pathname = `/${dbName}_missing`;

  const run = await retireDepartures(missing.href);

  expect(run.code).toBe(1);
  expect(run.stdout).toBe("");
  expect(run.stderr).toBe("retire:departures DATABASE_ERROR 3D000\n");
}, 20_000);
