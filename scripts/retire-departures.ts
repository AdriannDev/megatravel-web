// Retirement process (spec 002 R5, ADR-004). Usage: npm run retire:departures
// In one transaction: published departures past their retirement date and published programs
// with no available departure become `retirado`, each change logged in state_changes as
// `automatico`. Only states change; no row is deleted. A second run changes nothing.
// Exit code 0, or 1 with an error code on stderr.
import { registerHooks } from "node:module";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../src/db/client.ts";
import { departures, programs, settings, stateChanges } from "../src/db/schema.ts";
import { todayIn } from "../src/lib/content/time.ts";

const ACTOR = "retire-departures";
// Serialises overlapping runs (manual run while the cron is running).
const LOCK_KEY = sql`hashtext('megatravel:retire-departures')`;

// rules.ts imports "./time" without extension, which Node's type stripping cannot resolve
// (Next and Vitest can). Retry extensionless relative imports with ".ts"; nothing else changes.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (!/^\.\.?\/[^.]*$/.test(specifier)) throw error;
      return nextResolve(`${specifier}.ts`, context);
    }
  },
});
const { isDepartureAvailable, retirementDate } = await import("../src/lib/content/rules.ts");

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
type Entity = "program" | "departure";

async function retire(tx: Tx, entity: Entity, ids: string[], reason: string) {
  if (ids.length === 0) return;
  const table = entity === "program" ? programs : departures;
  // ADR-005: bump version so an editor holding the old one gets a conflict instead of a lost update.
  await tx
    .update(table)
    .set({ state: "retirado", version: sql`${table.version} + 1` })
    .where(and(inArray(table.id, ids), eq(table.state, "publicado")));
  await tx.insert(stateChanges).values(
    ids.map((entityId) => ({
      entity,
      entityId,
      fromState: "publicado" as const,
      toState: "retirado" as const,
      reason,
      source: "automatico" as const,
      actor: ACTOR,
    })),
  );
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL_MISSING");
  const result = await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);
    const [setting] = await tx.select({ timezone: settings.timezone }).from(settings).where(eq(settings.id, 1));
    if (!setting) throw new Error("SETTINGS_MISSING");
    const today = todayIn(setting.timezone);
    // `today` is already the agency date; an instant at UTC midnight of it, read in UTC, is that same date.
    const clock = { timezone: "UTC", now: new Date(`${today}T00:00:00Z`) };

    const publishedPrograms = await tx
      .select({ id: programs.id, retirementLeadDays: programs.retirementLeadDays })
      .from(programs)
      .where(eq(programs.state, "publicado"))
      .for("update");
    const programIds = publishedPrograms.map((p) => p.id);
    const rows = programIds.length
      ? await tx
          .select({ id: departures.id, programId: departures.programId, date: departures.date, state: departures.state, quota: departures.quota })
          .from(departures)
          .where(inArray(departures.programId, programIds))
          .for("update")
      : [];
    const leadDays = new Map(publishedPrograms.map((p) => [p.id, p.retirementLeadDays]));

    // Only by date: a published departure with quota 0 stays published (it is hidden, not retired).
    const expired = rows.filter(
      (d) => d.state === "publicado" && today >= retirementDate(d.date, leadDays.get(d.programId)!),
    );
    const expiredIds = new Set(expired.map((d) => d.id));
    const withAvailable = new Set(
      rows
        .filter((d) => !expiredIds.has(d.id))
        .filter((d) => isDepartureAvailable(d, { retirementLeadDays: leadDays.get(d.programId)! }, clock))
        .map((d) => d.programId),
    );
    const emptyPrograms = programIds.filter((id) => !withAvailable.has(id));

    await retire(tx, "departure", [...expiredIds], "fecha_retiro");
    await retire(tx, "program", emptyPrograms, "sin_salidas_disponibles");
    return { today, departures: expiredIds.size, programs: emptyPrograms.length };
  });
  process.stdout.write(
    `retire:departures today=${result.today} departures=${result.departures} programs=${result.programs}\n`,
  );
}

// Only the SQLSTATE or errno: driver messages may echo query parameters.
function errorCode(error: unknown): string {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: unknown };
  if (typeof code === "string") return code;
  return cause ? errorCode(cause) : "";
}

try {
  await main();
} catch (error) {
  const own = error instanceof Error && /^[A-Z_]+$/.test(error.message) ? error.message : "";
  process.stderr.write(`retire:departures ${own || `DATABASE_ERROR ${errorCode(error)}`.trim()}\n`);
  process.exitCode = 1;
} finally {
  if (process.env.DATABASE_URL) await getDb().$client.end();
}
