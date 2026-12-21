import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { bookings, cmsAuditEvents, departureOperations, departures, programs, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import type { Role } from "../auth/session";
import * as lists from "./booking-lists";
import { bookingStats } from "./booking-stats";

registerTestSchema();
const session = vi.hoisted(() => ({ role: "administrador" as Role, userId: crypto.randomUUID() }));
vi.mock(import("../auth/dal"), async (original) => {
  const dal = await original();
  return { ...dal, requireRole: async (...allowed: Role[]) => {
    if (!allowed.includes(session.role)) throw new dal.ForbiddenError();
    return session;
  } };
});

beforeAll(async () => {
  await getDb().insert(users).values({
    id: session.userId, role: "administrador", email: "booking-lists@ops.test",
    passwordHash: "$argon2id$v=19$m=19456,t=2,p=1$" + "Q".repeat(21) + "A$" + "Q".repeat(42) + "A",
  });
});
beforeEach(() => { session.role = "administrador"; });

test("live search and creation find the normalized list key used by the migration", async () => {
  const db = getDb();
  const { rows: [row] } = await db.execute(sql`
    insert into agencies (name, normalized_key) values (booking_list_name('Agencia Sur'), booking_list_key('Agencia Sur'))
    returning id
  `);
  const item = { id: row.id, name: "AGENCIA SUR" };
  session.role = "reservas";
  for (const variant of ["agencia sur", "Agencia  Súr ", "  agencia\tSU\u0301R\u00a0  "]) {
    expect(await lists.searchBookingList("agency", variant)).toMatchObject({ items: [item], exact: item });
    expect(await lists.createBookingListItem("agency", variant)).toEqual({ item });
  }
  expect(await db.execute(sql`select count(*)::int from agencies where normalized_key = 'AGENCIA SUR'`))
    .toMatchObject({ rows: [{ count: 1 }] });
  expect(await lists.createBookingListItem("advisor", "  Inés   Peña  ")).toMatchObject({ item: { name: "INÉS PEÑA" } });
  expect(await lists.searchBookingList("advisor", "ines pena")).toMatchObject({ exact: { name: "INÉS PEÑA" } });
  expect(await lists.listBookingItems("advisor")).toMatchObject([{ name: "INÉS PEÑA" }]);
});

test("an administrator renames and merges agencies, moving their bookings and auditing both changes", async () => {
  const db = getDb();
  const source = await lists.createBookingListItem("agency", "Mercado Centro");
  const target = await lists.createBookingListItem("agency", "Tour Valle");
  if (!("item" in source) || !("item" in target)) throw new Error("Expected two agency entries");
  const [program] = await db.insert(programs).values({ mtpeCode: 19211, title: "Listas", days: 5, nights: 4 }).returning();
  const [departure] = await db.insert(departures).values({
    programId: program.id, date: "2099-09-01", priceDouble: "100", quotaVisible: true,
  }).returning();
  await db.insert(departureOperations).values({ departureId: departure.id, type: "bloqueo", opState: "abierta", initialQuota: 10 });
  await db.insert(bookings).values([source.item, target.item].map(({ id, name }) => ({ departureId: departure.id, agencyId: id, agency: name })));

  expect(await lists.renameBookingListItem("agency", source.item.id, "TOUR VÁLLE")).toMatchObject({ error: "validation" });
  expect(await lists.renameBookingListItem("agency", target.item.id, "Viajes Valle")).toEqual({ item: { id: target.item.id, name: "VIAJES VALLE" } });
  expect(await db.select({ agency: bookings.agency }).from(bookings).where(eq(bookings.agencyId, target.item.id)))
    .toEqual([{ agency: "VIAJES VALLE" }]);

  session.role = "reservas";
  expect(await lists.mergeBookingListItems("agency", source.item.id, target.item.id)).toEqual({ error: "forbidden" });
  expect(await lists.renameBookingListItem("agency", source.item.id, "Mercado")).toEqual({ error: "forbidden" });
  session.role = "administrador";
  expect(await lists.mergeBookingListItems("agency", source.item.id, target.item.id)).toEqual({ item: { id: target.item.id, name: "VIAJES VALLE" } });
  expect(await lists.searchBookingList("agency", "Mercado Centro")).toMatchObject({ items: [], exact: null });
  expect(await db.select({ agencyId: bookings.agencyId, agency: bookings.agency }).from(bookings).where(eq(bookings.departureId, departure.id)))
    .toEqual(Array.from({ length: 2 }, () => ({ agencyId: target.item.id, agency: "VIAJES VALLE" })));
  expect((await bookingStats({ month: "2099-09" })).agencies).toEqual([
    { key: target.item.id, label: "VIAJES VALLE", sold: 0, held: 0, bookings: 2 },
  ]);
  expect(await db.select().from(cmsAuditEvents)).toEqual(expect.arrayContaining([
    expect.objectContaining({ actor: session.userId, entity: "catalog", entityId: target.item.id, action: "cambio" }),
    expect.objectContaining({ actor: session.userId, entity: "catalog", entityId: source.item.id, action: "baja" }),
  ]));
});

test("users without booking write permissions cannot search or create booking list items", async () => {
  session.role = "marketing";
  expect(await lists.searchBookingList("agency", "Sur")).toEqual({ error: "forbidden" });
  expect(await lists.createBookingListItem("advisor", "Ana")).toEqual({ error: "forbidden" });
});
