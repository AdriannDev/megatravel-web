import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { createProgram, setProgramState, updateProgram } from "../../app/admin/programas/actions";
import { getDb } from "../../db/client";
import { cruiseLines, programs, settings, stateChanges, users } from "../../db/schema";
import type { Role } from "../auth/session";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required for database tests");

// Private database: test files run in parallel and others truncate users (and so programs) in the shared one.
const name = `megatravel_test_programs_${process.pid}`;
const admin = drizzle({ connection: url });

// The real requireRole runs; only the cookie jar and the session lookup are faked.
const session = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  const jar = new Map([[SESSION_COOKIE, { value: "token" }]]);
  return { cookies: () => Promise.resolve(jar) };
});
vi.mock(import("../auth/session"), async (original) => Object.assign({}, await original(), { validateSessionToken: session }));

// Well-formed but unusable hash: these users never log in, the session is mocked.
const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"A".repeat(22)}$${"A".repeat(43)}`;
const PERU = { mtpeCode: 10038, title: "Perú mágico", days: 8, nights: 7 };
const ids: Partial<Record<Role, string>> = {};
const db = () => getDb();
const allPrograms = () => db().select().from(programs);
const signInAs = (role: Role) => session.mockResolvedValue({ userId: ids[role]!, role });

async function created(input: object = PERU) {
  const result = await createProgram(input);
  if ("error" in result) throw new Error(result.error);
  return result;
}

beforeAll(async () => {
  await admin.execute(sql.raw(`drop database if exists "${name}"`));
  await admin.execute(sql.raw(`create database "${name}"`));
  const own = new URL(url);
  own.pathname = `/${name}`;
  vi.stubEnv("DATABASE_URL", own.href);
  await migrate(db(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await db().execute(sql`truncate ${programs}, ${stateChanges}, ${users} cascade`);
  // Truncating users cascades to settings; restore the single row the migration seeds.
  await db().insert(settings).values({ id: 1 }).onConflictDoNothing();
  for (const role of ["marketing", "producto", "administrador"] as const) {
    const [user] = await db().insert(users).values({ email: `${role}@megatravel.test`, passwordHash: HASH, role }).returning();
    ids[role] = user.id;
  }
  signInAs("producto");
});

afterAll(async () => {
  await db().$client.end();
  await admin.execute(sql.raw(`drop database "${name}"`));
  await admin.$client.end();
  vi.unstubAllEnvs();
});

test("R13: a program keeps the MTPE code it was given, and notes copy the current templates", async () => {
  await db().update(settings).set({ notesKeepInMindTemplate: "Tener en cuenta v1", notesConditionsTemplate: "Condiciones v1" });

  const first = await created();
  const second = await created({ ...PERU, mtpeCode: 20001, title: "Turquía", cities: ["Estambul", " Capadocia "] });

  expect(first).toMatchObject({ mtpeCode: 10038, version: 1 });
  expect(second).toMatchObject({ mtpeCode: 20001, version: 1 });
  const [row] = await db().select().from(programs).where(eq(programs.id, second.id));
  expect(row).toMatchObject({
    state: "borrador",
    cities: ["Estambul", "Capadocia"],
    notesKeepInMind: "Tener en cuenta v1",
    notesConditions: "Condiciones v1",
    createdBy: ids.producto,
  });
});

test("R13: a code already in use is DUPLICATE_CODE and nothing is written", async () => {
  await created();

  expect(await createProgram({ ...PERU, title: "Turquía" })).toEqual({ error: "DUPLICATE_CODE" });

  expect(await allPrograms()).toMatchObject([{ mtpeCode: 10038, title: PERU.title }]);
});

test.each([
  ["no MTPE code", { title: "Perú", days: 8, nights: 7 }],
  ["MTPE code 0", { ...PERU, mtpeCode: 0 }],
  ["negative MTPE code", { ...PERU, mtpeCode: -10038 }],
  ["decimal MTPE code", { ...PERU, mtpeCode: 10038.5 }],
  ["MTPE code as text", { ...PERU, mtpeCode: "10038" }],
  ["MTPE code too big for integer", { ...PERU, mtpeCode: 2_147_483_648 }],
  ["no title", { mtpeCode: 10038, days: 8, nights: 7 }],
  ["blank title", { ...PERU, title: "  " }],
  ["zero days", { ...PERU, days: 0 }],
  ["negative lead days", { ...PERU, retirementLeadDays: -1 }],
  ["notes on create", { ...PERU, notesConditions: "mine" }],
  ["unknown field", { ...PERU, state: "publicado" }],
  ["not an object", "Perú"],
])("createProgram with %s returns validation and writes nothing", async (_case, input) => {
  expect(await createProgram(input)).toEqual({ error: "validation" });
  expect(await allPrograms()).toEqual([]);
});

test("R9: of two saves from the same version the first wins and the second is a conflict that changes nothing", async () => {
  const { id } = await created();

  expect(await updateProgram(id, 1, { title: "Primero", days: 9 })).toEqual({ version: 2 });
  expect(await updateProgram(id, 1, { title: "Segundo", nights: 1 })).toEqual({ error: "conflict" });

  expect(await allPrograms()).toMatchObject([{ title: "Primero", days: 9, nights: 7, version: 2 }]);
});

test("T16b: origin and cruise line are saved, cleared to null, and a missing or malformed cruise line writes nothing", async () => {
  const { id } = await created();
  const [line] = await db().insert(cruiseLines).values({ name: "Royal Caribbean", createdBy: ids.producto!, updatedBy: ids.producto! }).returning();

  expect(await updateProgram(id, 1, { origin: "  Lima ", cruiseLineId: line.id })).toEqual({ version: 2 });
  expect(await allPrograms()).toMatchObject([{ origin: "Lima", cruiseLineId: line.id }]);
  expect(await updateProgram(id, 2, { origin: "  ", cruiseLineId: null })).toEqual({ version: 3 });
  expect(await allPrograms()).toMatchObject([{ origin: null, cruiseLineId: null }]);

  for (const data of [{ cruiseLineId: "00000000-0000-4000-8000-000000000000" }, { cruiseLineId: "royal" }]) {
    expect(await updateProgram(id, 3, { origin: "Cusco", ...data })).toEqual({ error: "validation" });
  }
  expect(await createProgram({ ...PERU, mtpeCode: 20001, cruiseLineId: "00000000-0000-4000-8000-000000000000" })).toEqual({ error: "validation" });
  expect(await allPrograms()).toMatchObject([{ origin: null, cruiseLineId: null, version: 3 }]);

  const longOrigin = "x".repeat(201); // catalog names have no length cap (spec 009 §6)
  expect(await updateProgram(id, 3, { origin: longOrigin })).toEqual({ version: 4 });
  expect(await allPrograms()).toMatchObject([{ origin: longOrigin, version: 4 }]);
});

test("updateProgram rejects bad ids, versions and data with validation", async () => {
  const { id } = await created();

  for (const [badId, version, data] of [
    ["not-a-uuid", 1, { title: "X" }],
    [id, 0, { title: "X" }],
    [id, 2_147_483_648, { title: "X" }],
    [id, 1, { days: 2_147_483_648 }],
    [id, 1, {}],
    [id, 1, { cities: ["Lima", ""] }],
    [id, 1, { mtpeCode: 20001 }],
  ]) {
    expect(await updateProgram(badId, version, data)).toEqual({ error: "validation" });
  }
  expect(await createProgram({ ...PERU, nights: 2_147_483_648 })).toEqual({ error: "validation" });
  expect(await allPrograms()).toMatchObject([{ title: PERU.title, version: 1 }]);
});

test.each([undefined, "", "   "])("R6: setProgramState with reason %j is a validation error and nothing changes", async (reason) => {
  const { id } = await created();

  expect(await setProgramState(id, "retirado", reason)).toEqual({ error: "validation" });

  expect(await allPrograms()).toMatchObject([{ state: "borrador", version: 1 }]);
  expect(await db().$count(stateChanges)).toBe(0);
});

test("R6: with a reason the change is logged as manual with its author, and bumps the version (ADR-005)", async () => {
  const { id } = await created();
  signInAs("administrador");

  expect(await setProgramState(id, "publicado", "Listo")).toEqual({ version: 2 });
  expect(await setProgramState(id, "retirado", "  Sin hoteles  ")).toEqual({ version: 3 });
  expect(await setProgramState(id, "retirado", "Otra vez")).toEqual({ error: "validation" });
  expect(await setProgramState(id, "borrador", "Volver")).toEqual({ error: "validation" });

  expect(await allPrograms()).toMatchObject([{ state: "retirado", version: 3, updatedBy: ids.administrador }]);
  expect(await db().select().from(stateChanges).orderBy(stateChanges.changedAt)).toMatchObject([
    { entity: "program", entityId: id, fromState: "borrador", toState: "publicado", reason: "Listo", source: "manual", actor: ids.administrador },
    { entity: "program", entityId: id, fromState: "publicado", toState: "retirado", reason: "Sin hoteles", source: "manual", actor: ids.administrador },
  ]);
  expect(await updateProgram(id, 1, { title: "Editor abierto" })).toEqual({ error: "conflict" });
});

test("setProgramState on a missing program is a conflict", async () => {
  expect(await setProgramState("00000000-0000-4000-8000-000000000000", "retirado", "Motivo")).toEqual({ error: "conflict" });
});

test("R7: Marketing is rejected on the server and nothing is written", async () => {
  const { id } = await created();
  signInAs("marketing");

  expect(await createProgram(PERU)).toEqual({ error: "forbidden" });
  expect(await updateProgram(id, 1, { title: "Marketing" })).toEqual({ error: "forbidden" });
  expect(await setProgramState(id, "publicado", "Motivo")).toEqual({ error: "forbidden" });

  expect(await allPrograms()).toMatchObject([{ title: PERU.title, state: "borrador", version: 1 }]);
  expect(await db().$count(stateChanges)).toBe(0);
});

test("A-01: a database error keeps operation and SQLSTATE but drops catalog text and account ids", async () => {
  const zoneId = "00000000-0000-4000-8000-000000000000"; // well-formed, so only the FK rejects it
  const error: Error = await createProgram({ ...PERU, title: "Texto de catálogo A-01", zoneId }).then(
    () => expect.fail("expected a database error"),
    (caught: Error) => caught,
  );

  expect(error.message).toBe("createProgram: database error 23503");
  expect(error.cause).toBeUndefined();
  const logged = `${error.stack} ${JSON.stringify(error)}`;
  for (const secret of ["Texto de catálogo A-01", zoneId, ids.producto!]) expect(logged).not.toContain(secret);
  expect(await allPrograms()).toEqual([]);
});
