import { expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { departureOperations, departures, operationDeadlines, programs, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { listAlerts, unreadAlerts } from "./alert-list";
import { markAlertsRead } from "./alerts";
import { listOperationRows } from "./rows";
import { seatStats } from "./stats";

registerTestSchema();
const requireRole = vi.hoisted(() => vi.fn());
vi.mock("../auth/dal", () => ({ requireRole }));

test("read state follows the user and the level, with missing air deadlines shown separately", async () => {
  const db = getDb();
  const [first, second] = await db.insert(users).values(["one", "two"].map((name) => ({
    role: "marketing" as const, email: name + "@alerts.test",
    passwordHash: "$argon2id$v=19$m=19456,t=2,p=1$" + "Q".repeat(21) + "A$" + "Q".repeat(42) + "A",
  }))).returning();
  const [program] = await db.insert(programs).values({ mtpeCode: 19001, title: "Andes", days: 5, nights: 4 }).returning();
  const [departure] = await db.insert(departures).values({
    programId: program.id, date: "2040-02-01", quota: 5, quotaVisible: true, priceDouble: "1000",
  }).returning();
  await db.insert(departureOperations).values({ departureId: departure.id, initialQuota: 5, opState: "abierta", type: "bloqueo" });
  await db.insert(operationDeadlines).values([
    { departureId: departure.id, label: "Hotel", dueOn: "2040-01-22" },
    { departureId: departure.id, label: "Traslados", dueOn: "2040-01-31" },
  ]);

  try {
    vi.setSystemTime(new Date("2040-01-01T13:00:00Z"));
    requireRole.mockResolvedValue({ role: first.role, userId: first.id });
    const [amber] = await listAlerts(first.id, { level: "amber" });
    expect(amber).toMatchObject({ label: "Hotel", daysLeft: 21, read: false });
    expect(await listAlerts(first.id, { level: "missing" })).toMatchObject([{ label: "Sin fecha límite", dueOn: null }]);
    expect(await markAlertsRead(first.id, [amber.key])).toEqual({ marked: 1 });
    expect((await listAlerts(first.id, { level: "amber" }))[0].read).toBe(true);
    expect(await unreadAlerts(second.id)).toEqual({ count: 0, urgentCount: 0, latest: [] });

    requireRole.mockResolvedValue({ role: second.role, userId: second.id });
    expect(await unreadAlerts(second.id)).toEqual({
      count: 2,
      urgentCount: 0,
      latest: [
        { key: amber.key, departureId: departure.id, programName: program.title, dueOn: "2040-01-22", level: "amber" },
        { key: expect.any(String), departureId: departure.id, programName: program.title, dueOn: "2040-01-31", level: "amber" },
      ],
    });

    vi.setSystemTime(new Date("2040-01-02T13:00:00Z"));
    requireRole.mockResolvedValue({ role: first.role, userId: first.id });
    const [red] = await listAlerts(first.id, { level: "red" });
    expect(red).toMatchObject({ level: "red", daysLeft: 20, read: false });
    expect(red.key).not.toBe(amber.key);
    expect(await unreadAlerts(first.id)).toMatchObject({
      count: 2,
      urgentCount: 1,
      latest: [{ key: red.key }, { dueOn: "2040-01-31" }],
    });
    expect(seatStats(await listOperationRows())).toMatchObject({ urgent: 1, exposed: 5 });
  } finally {
    vi.useRealTimers();
  }
});
