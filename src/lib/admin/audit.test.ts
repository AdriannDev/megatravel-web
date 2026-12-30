import { eq, sql } from "drizzle-orm";
import { expect, test } from "vitest";
import { getDb } from "../../db/client";
import { cmsAuditEvents, departures, operationAudit, programs, quotaHistory, quotaMovements, stateChanges, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { listAdminAudit, listAdminAuditOptions, recordCmsAudit } from "./audit";

registerTestSchema();

test("history scopes filters, options and totals to visible events and pages through tied timestamps", async () => {
  const db = getDb();
  const when = new Date("2026-12-15T04:59:59.999Z");
  const [user] = await db.insert(users).values({
    email: "luz@example.test", displayName: "Luz", role: "administrador",
    passwordHash: `$argon2id$v=19$m=19456,t=2,p=1$${"A".repeat(22)}$${"A".repeat(43)}`,
  }).returning();
  const who = { actor: user.id, updatedBy: user.id, createdBy: user.id };
  const [program] = await db.insert(programs).values({ mtpeCode: 10294, title: "Lima", days: 2, nights: 1, ...who }).returning();
  const [departure] = await db.insert(departures).values({ programId: program.id, date: "2027-03-02", priceDouble: "10", quotaVisible: true, ...who }).returning();
  const [movement] = await db.insert(quotaMovements).values({ departureId: departure.id, kind: "no_devuelto", delta: 0,
    reason: "private movement reason", origin: "operaciones", ...who }).returning();
  await db.insert(operationAudit).values([
    { entity: "movement", entityId: movement.id, action: "alta", at: when, after: { reason: "private movement reason" }, ...who },
    { entity: "passenger", entityId: user.id, action: "alta", at: when, after: { name: "private passenger name" }, ...who },
  ]);
  await db.insert(quotaHistory).values({ departureId: departure.id, oldQuota: 6, newQuota: 5,
    source: "operaciones", changedAt: when, ...who });
  await db.insert(stateChanges).values({ entity: "program", entityId: program.id, fromState: "publicado", toState: "retirado",
    changedAt: when, reason: "private retirement reason", source: "automatico", actor: "retire-departures" });
  const cmsEvents = Array.from({ length: 49 }, () => ({
    entity: "program" as const, entityId: program.id, record: "MTPE-10294", action: "cambio" as const, timestamp: when, actor: user.id,
  }));
  await db.insert(cmsAuditEvents).values([...cmsEvents,
    { entity: "user", entityId: user.id, action: "desbloqueo", timestamp: when, actor: "accounts-service" },
    { ...cmsEvents[0], timestamp: new Date("2026-12-15T05:00:00.000Z") },
  ]);
  const product = { userId: user.id, role: "producto" } as const;
  const filters = { from: "2026-12-14", to: "2026-12-14", record: "mTpe-10294" };
  const first = await listAdminAudit(product, filters);
  expect(first).toMatchObject({ total: 52, nextCursor: expect.any(String) });
  expect(first.items).toHaveLength(50);
  const second = await listAdminAudit(product, { ...filters, cursor: first.nextCursor! });
  expect(second).toMatchObject({ total: 52, nextCursor: null });
  expect(second.items).toHaveLength(2);
  const all = [...first.items, ...second.items];
  expect(new Set(all.map(({ key }) => key)).size).toBe(52);
  expect(all).toEqual(expect.arrayContaining([
    expect.objectContaining({ actor: "Luz", action: "movimiento", summary: expect.stringContaining("No devuelto") }),
    expect.objectContaining({ actor: "Luz", action: "cupo", summary: expect.stringContaining("6 → 5") }),
    expect.objectContaining({ actor: "retire-departures", action: "estado", summary: expect.stringContaining("publicado → retirado") }),
  ]));
  expect(JSON.stringify(all)).not.toContain("private");
  expect(await listAdminAudit(product, { ...filters, actor: user.id, action: "cambio" })).toMatchObject({ total: 49 });
  expect(await listAdminAudit(product, { ...filters, actor: "accounts-service", action: "desbloqueo" })).toMatchObject({ total: 0 });
  expect(await listAdminAuditOptions(product)).toEqual({ actors: expect.arrayContaining([{ value: user.id, label: "Luz" }]),
    actions: expect.not.arrayContaining(["desbloqueo"]) });
  expect(await listAdminAudit({ ...product, role: "administrador" }, {})).toMatchObject({ total: 54 });
  for (const role of ["marketing", "ventas", "reservas"] as const) {
    await expect(listAdminAudit({ ...product, role }, {})).rejects.toThrow("FORBIDDEN");
    await expect(listAdminAuditOptions({ ...product, role })).rejects.toThrow("FORBIDDEN");
  }
});

test("new events roll back with their write and keep the record after deletion", async () => {
  const db = getDb();
  const actor = "test-service";
  const [program] = await db.insert(programs).values({ mtpeCode: 10295, title: "Cusco", days: 3, nights: 2 }).returning();
  await expect(db.transaction(async (tx) => {
    await recordCmsAudit(tx, { entity: "program", entityId: program.id, action: "cambio", actor });
    throw new Error("rollback fixture");
  })).rejects.toThrow("rollback fixture");
  await db.transaction(async (tx) => {
    await recordCmsAudit(tx, { entity: "program", entityId: program.id, action: "baja", actor });
    await tx.delete(programs).where(eq(programs.id, program.id));
  });
  const { items, total } = await listAdminAudit({ userId: "admin", role: "administrador" }, { record: "MTPE-10295" });
  expect(total).toBe(1);
  expect(items).toMatchObject([{ actor, action: "baja", record: "MTPE-10295" }]);
  await expect(db.execute(sql`update cms_audit_events set record = 'changed' where entity_id = ${program.id}`)).rejects.toThrow();
});
