import { randomBytes } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { beforeAll, expect, test } from "vitest";
import { departureOperations, departures, programs, settings, stateChanges } from "../src/db/schema";
import { registerTestSchema } from "../src/db/test-schema";
import { addDays, todayIn } from "../src/lib/content/time";
import { runNpmScript } from "./run-npm-script-test";

const { db, url } = registerTestSchema({ useAppDb: false });
// A zone far from UTC, so a run that compared against the server date would show up.
const TIMEZONE = "Pacific/Kiritimati";

beforeAll(async () => {
  await db.update(settings).set({ timezone: TIMEZONE });
});

// One fixed instant for seeding, the CLI and the assertions (only `time.ts` reads the real clock).
// 12:00 UTC is already the next day in Kiritimati (UTC+14), so a run that used the UTC date would
// retire a different set. The child gets it through a preload that only replaces `Date`.
const NOW = Date.UTC(2026, 5, 15, 12, 0, 0);
const TODAY = todayIn(TIMEZONE, new Date(NOW));
const UTC_DAY = "2026-06-15";
function retireDepartures(databaseUrl = url, now = NOW) {
  const fixedClock = encodeURIComponent(
    `const R=Date;class D extends R{constructor(...a){a.length?super(...a):super(${now})}static now(){return ${now}}}globalThis.Date=D;`,
  );
  const NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --import=data:text/javascript,${fixedClock}`.trim();
  return runNpmScript(["run", "--silent", "retire:departures"], {
    DATABASE_URL: databaseUrl,
    NODE_OPTIONS,
  });
}

type State = "borrador" | "publicado" | "retirado";

let mtpeCode = 10000;
async function program(title: string, state: State) {
  const [row] = await db
    .insert(programs)
    .values({ mtpeCode: ++mtpeCode, title, state, days: 5, nights: 4 })
    .returning({ id: programs.id });
  return row.id;
}

async function departure(programId: string, offsetDays: number, state: State, quota = 1, retirementLeadDays = 0) {
  const date = addDays(TODAY, offsetDays);
  const [row] = await db
    .insert(departures)
    .values({ programId, date, state, quota, quotaVisible: false, priceDouble: "1000.00", retirementLeadDays })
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
  // Lead 3 days: the cutoff of a departure in 3 days is today, and it is available through today.
  const kept = await program("Con salida disponible", "publicado");
  const keptFuture = await departure(kept, 4, "publicado", 1, 3);
  const keptAtCutoff = await departure(kept, 3, "publicado", 1, 3);
  const keptPast = await departure(kept, -10, "publicado", 1, 3);
  const keptDraft = await departure(kept, -10, "borrador", 1, 3);
  const keptRetired = await departure(kept, -10, "retirado", 1, 3);
  const keptClosed = await departure(kept, 20, "retirado", 1, 3);
  await db.insert(departureOperations).values({
    departureId: keptClosed, type: "bloqueo", initialQuota: 1, opState: "cerrada", stateReason: "Cierre operativo",
  });

  const expired = await program("Todas vencidas", "publicado");
  const zeroLeadAtCutoff = await departure(kept, 0, "publicado");
  const expiredPast = await departure(expired, -3, "publicado");

  // Quota 0 hides the departure in the catalog and keeps both entities published.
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
  expect(first.stdout).toBe(`retire:departures today=${TODAY} departures=4 programs=2\n`);
  const after = await snapshot();

  // Nothing deleted, nothing but state and version changed.
  expect(after.programs).toHaveLength(before.programs.length);
  expect(after.departures).toHaveLength(before.departures.length);
  const strip = (row: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(row).filter(([key]) => !["state", "version", "updatedAt"].includes(key)));
  expect(after.programs.map(strip)).toEqual(before.programs.map(strip));
  expect(after.departures.map(strip)).toEqual(before.departures.map(strip));

  expect(stateOf(after.departures, keptFuture)).toBe("publicado");
  expect(stateOf(after.departures, keptAtCutoff)).toBe("publicado");
  expect(stateOf(after.departures, keptPast)).toBe("retirado");
  expect(stateOf(after.departures, keptDraft)).toBe("borrador");
  expect(stateOf(after.departures, keptRetired)).toBe("retirado");
  expect(after.departures.find(({ id }) => id === keptClosed)).toEqual(before.departures.find(({ id }) => id === keptClosed));
  expect(await db.select().from(departureOperations).where(eq(departureOperations.departureId, keptClosed)))
    .toMatchObject([{ opState: "cerrada", version: 1 }]);
  expect(stateOf(after.departures, zeroLeadAtCutoff)).toBe("publicado");
  expect(stateOf(after.departures, expiredPast)).toBe("retirado");
  expect(stateOf(after.departures, soldOutDeparture)).toBe("publicado");
  // R5 retires published departures by date whatever the program's state.
  expect(stateOf(after.departures, draftPast)).toBe("retirado");
  expect(stateOf(after.departures, draftFuture)).toBe("publicado");
  expect(stateOf(after.departures, retiredProgramPast)).toBe("retirado");

  expect(stateOf(after.programs, kept)).toBe("publicado");
  expect(stateOf(after.programs, expired)).toBe("retirado");
  expect(stateOf(after.programs, soldOut)).toBe("publicado");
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
  expect(logged).toHaveLength(6);
  expect(logged).toEqual(
    expect.arrayContaining([
      row("departure", keptPast, "fecha_retiro"),
      row("departure", expiredPast, "fecha_retiro"),
      row("departure", draftPast, "fecha_retiro"),
      row("departure", retiredProgramPast, "fecha_retiro"),
      row("program", expired, "sin_salidas_disponibles"),
      row("program", empty, "sin_salidas_disponibles"),
    ]),
  );

  const second = await retireDepartures();

  expect(second).toMatchObject({ code: 0, stderr: "" });
  expect(second.stdout).toBe(`retire:departures today=${TODAY} departures=0 programs=0\n`);
  expect(await snapshot()).toEqual(after);

  const next = await retireDepartures(url, NOW + 86_400_000);
  expect(next).toMatchObject({ code: 0, stdout: `retire:departures today=${addDays(TODAY, 1)} departures=2 programs=0\n` });
  const tomorrow = await snapshot();
  expect(stateOf(tomorrow.departures, keptAtCutoff)).toBe("retirado");
  expect(stateOf(tomorrow.departures, zeroLeadAtCutoff)).toBe("retirado");
  expect(stateOf(tomorrow.departures, keptFuture)).toBe("publicado");
}, 30_000);

test("exits with 1 and only an error code when the database fails", async () => {
  const missing = new URL(url);
  missing.pathname = `/retire_departures_${randomBytes(8).toString("hex")}_missing`;

  const run = await retireDepartures(missing.href);

  expect(run.code).toBe(1);
  expect(run.stdout).toBe("");
  expect(run.stderr).toBe("retire:departures DATABASE_ERROR 3D000\n");
}, 20_000);
