import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { upsertPromotion } from "../../app/admin/promociones/actions";
import { assignPromotionAction } from "../../app/admin/salidas/actions";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import { cmsAuditEvents, departures, programs, promotions, users } from "../../db/schema";
import type { Role } from "../auth/session";
import { listPromotions, parsePromotionInput } from "./promotions";
import { isPromotionActive } from "./rules";

registerTestSchema();
// Real requireRole; only the session is stubbed.
const lookup = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  return { cookies: async () => new Map([[SESSION_COOKIE, { value: "promo" }]]) };
});
vi.mock(import("../auth/session"), async (load) => ({ ...(await load()), validateSessionToken: lookup }));

const ARGON = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
const SUMMER = { name: "Campana de verano", label: "Verano", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-01-31" };
const MISSING = "00000000-0000-4000-8000-000000000000";
const people: Partial<Record<Role, string>> = {};
let trips: string[] = [];
const conn = () => getDb();
const login = (role: Role) => lookup.mockResolvedValue({ userId: people[role]!, role });
const trip = () => conn().select().from(departures).orderBy(departures.date);
const promotion = async () => ((await upsertPromotion(null, SUMMER)) as { id: string }).id;

beforeEach(async () => {
  await conn().execute(sql`truncate ${programs}, ${promotions}, ${users} cascade`);
  const staff = (["marketing", "producto", "administrador"] as const).map((role) => ({ email: `${role}@p.test`, passwordHash: ARGON, role }));
  (await conn().insert(users).values(staff).returning()).forEach((user) => (people[user.role] = user.id));
  const [program] = await conn().insert(programs).values({ mtpeCode: 10001, title: "Caribe", days: 6, nights: 5 }).returning();
  const rows = ["2027-01-10", "2027-02-10", "2027-03-10"].map((date) => ({ programId: program.id, date, quotaVisible: true, priceDouble: "999.00" }));
  trips = (await conn().insert(departures).values(rows).returning()).map((row) => row.id);
  login("marketing");
});

test("024 R9: saves the campaign design and style with versioning and keeps the design on rename", async () => {
  const campaign = { ...SUMMER, design: "san_valentin", style: "triple_incentivo" };
  const created = await upsertPromotion(null, campaign);
  expect(created).toEqual({ id: expect.any(String), version: 1 });
  const { id } = created as { id: string };
  expect(await upsertPromotion(id, { ...campaign, design: "ano_nuevo" }, 1)).toEqual({ id, version: 2 });
  expect(await upsertPromotion(id, { ...SUMMER, name: "Invierno", label: " Invierno ", style: campaign.style }, 2)).toEqual({ id, version: 3 });
  const replaced = { ...SUMMER, name: "Invierno", label: "Invierno", design: "ano_nuevo", style: campaign.style, version: 3, createdBy: people.marketing };
  expect(await conn().select().from(promotions)).toMatchObject([replaced]);
  // A second editor still holding version 1 changes nothing; a missing id is also a conflict.
  expect(await upsertPromotion(id, campaign, 1)).toEqual({ error: "conflict" });
  expect(await upsertPromotion(MISSING, SUMMER, 1)).toEqual({ error: "conflict" });
  expect(await conn().select().from(promotions)).toMatchObject([replaced]);
  const events = await conn().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, id));
  expect(events.map(({ action }) => action).sort()).toEqual(["alta", "cambio", "cambio"]);
  for (const action of ["alta", "cambio"]) {
    expect(events).toContainEqual(expect.objectContaining({ entity: "promotion", actor: people.marketing, action,
      summary: { fields: expect.arrayContaining(["style", "design"]) } }));
  }
});

test("024 R9: accepts each label design and rejects the retired card style", () => {
  for (const design of ["generica", "fiestas_patrias", "semana_santa", "crucero_mega", "ano_nuevo", "san_valentin"]) {
    expect(parsePromotionInput({ ...SUMMER, design, style: "triple_incentivo" })).toMatchObject({ design, style: "triple_incentivo" });
  }
  expect(parsePromotionInput({ ...SUMMER, style: "cinta" })).toBeNull();
});

test("upsertPromotion rejects bad fields, unknown style, and an edit without a valid version (or a create with one); writes nothing", async () => {
  const bad = [{ name: " " }, { color: "#F60" }, { label: undefined }, { endsOn: "2027-02-30" }, { startsOn: "2027-02-01" }, { extra: 1 },
    { style: "oferta" }, { style: "cinta" }, { style: null }, { design: "verano" }, { design: null }];
  for (const change of bad) expect(await upsertPromotion(null, { ...SUMMER, ...change })).toEqual({ error: "validation" });
  expect(await upsertPromotion(null, SUMMER, 1)).toEqual({ error: "validation" });
  expect(await conn().$count(promotions)).toBe(0);
  const id = await promotion();
  for (const version of [undefined, 0, 1.5, "1"]) expect(await upsertPromotion(id, SUMMER, version)).toEqual({ error: "validation" });
  expect(await conn().select().from(promotions)).toMatchObject([{ style: "estandar", version: 1 }]);
});

test("listPromotions returns every promotion with style and version, latest start first, then label", async () => {
  for (const [label, startsOn] of [["B", "2027-01-01"], ["A", "2027-01-01"], ["C", "2027-03-01"]]) await upsertPromotion(null, { ...SUMMER, label, startsOn, endsOn: "2027-03-31" });
  const [featured] = await conn().select().from(promotions).where(eq(promotions.label, "C"));
  await conn().update(departures).set({ promotionId: featured.id, state: "retirado" }).where(eq(departures.id, trips[0]));
  await conn().update(departures).set({ promotionId: featured.id }).where(eq(departures.id, trips[1]));
  const rows = await listPromotions();
  expect(rows.map((row) => row.label)).toEqual(["C", "A", "B"]);
  expect(Object.keys(rows[0]).sort()).toEqual(["color", "design", "endsOn", "id", "label", "linkedDepartures", "name", "startsOn", "style", "updatedAt", "version"]);
  expect(rows.map((row) => row.linkedDepartures)).toEqual([2, 0, 0]);
  expect(rows[0]).toMatchObject({ design: "generica", style: "estandar", version: 1 });
});

test("upsertPromotion rejects a reserved label of the catalog filter (013 api.md §2), in any case and with spaces", async () => {
  for (const label of ["nuevo", "Nuevo", " NUEVO ", "activas", "  Activas"]) {
    expect(await upsertPromotion(null, { ...SUMMER, label })).toEqual({ error: "validation" });
  }
  const id = await promotion();
  expect(await upsertPromotion(id, { ...SUMMER, label: "Nuevo" }, 1)).toEqual({ error: "validation" });
  expect(await conn().select({ label: promotions.label }).from(promotions)).toEqual([{ label: "Verano" }]);
  expect(await upsertPromotion(null, { ...SUMMER, label: "Nuevos destinos" })).toHaveProperty("id");
});

test("a saved range is shown on its first and last day only (isPromotionActive, agency zone)", async () => {
  const [row] = await conn().select().from(promotions).where(eq(promotions.id, await promotion()));
  const at = (iso: string) => isPromotionActive(row, { timezone: "America/Lima", now: new Date(iso) });
  const edges /* Lima is UTC-5: 2027-01-01T04:59Z is still 2026-12-31 there */ = ["2027-01-01T04:59:00Z", "2027-01-01T05:00:00Z", "2027-02-01T04:59:00Z", "2027-02-01T05:00:00Z"];
  expect(edges.map(at)).toEqual([false, true, true, false]);
});

test("015 R3: a promotion saved without either date is always active", async () => {
  const { name, label, color } = SUMMER;
  expect(await upsertPromotion(null, { name, label, color })).toHaveProperty("id");
  const [row] = await conn().select().from(promotions);
  expect(row).toMatchObject({ name, label, startsOn: null, endsOn: null });
  for (const iso of ["2000-01-01T04:59:00Z", "2100-12-31T05:00:00Z"]) {
    expect(isPromotionActive(row, { timezone: "America/Lima", now: new Date(iso) })).toBe(true);
  }
});

const v1 = (...ids: string[]) => ids.map((id) => ({ id, version: 1 }));

test("assignPromotionAction sets 1 departure, or several in one action, and bumps their version", async () => {
  const id = await promotion();
  login("producto");
  expect(await assignPromotionAction(v1(trips[0]), id)).toEqual({ departures: [{ id: trips[0], version: 2 }] });
  expect(await assignPromotionAction(v1(trips[1], trips[2]), id)).toMatchObject({ departures: { length: 2 } });
  expect((await trip()).map((row) => [row.promotionId, row.updatedBy])).toEqual(Array(3).fill([id, people.producto]));
  await assignPromotionAction(trips.map((trip) => ({ id: trip, version: 2 })), null);
  expect((await trip()).map((row) => row.promotionId)).toEqual([null, null, null]);
  const events = await conn().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.actor, people.producto!));
  expect(events.map(({ entityId }) => entityId).sort()).toEqual([...trips, ...trips].sort());
  for (const event of events) expect(event).toMatchObject({ entity: "departure", action: "cambio", summary: { fields: ["promotionId"] } });
});

test("assignPromotionAction is all or nothing; a stale version (ADR-005) or missing departure is conflict; bad input is validation", async () => {
  const [id, other] = [await promotion(), await promotion()];
  login("administrador");
  expect(await assignPromotionAction(v1(trips[0]), id)).toMatchObject({ departures: [{ version: 2 }] });
  const before = await trip();
  // A second editor still holding version 1 of trips[0] must not overwrite the first assignment.
  expect(await assignPromotionAction(v1(...trips), other)).toEqual({ error: "conflict" });
  expect(await assignPromotionAction(v1(trips[1], MISSING), id)).toEqual({ error: "conflict" });
  expect(await assignPromotionAction(v1(trips[1]), MISSING)).toEqual({ error: "validation" });
  for (const bad of [[], v1("x"), v1(trips[1], trips[1]), [{ id: trips[1] }], [trips[1]]])
    expect(await assignPromotionAction(bad, null)).toEqual({ error: "validation" });
  expect(await trip()).toEqual(before);
});
