import { sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../../db/client";
import { departures, programs, promotions, users } from "../../../db/schema";
import { registerTestSchema } from "../../../db/test-schema";
import type { Role } from "../../../lib/auth/session";
import { confirmDelete, previewDelete } from "../programas/actions";
import { assignPromotion, upsertPromotion } from "./actions";

registerTestSchema();
// Spec 013 R2 (002 R8): the real requireRole guards each action; only the session lookup is replaced.
const whoami = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE: name } = await vi.importActual<typeof import("../../../lib/auth/session")>("../../../lib/auth/session");
  return { cookies: () => Promise.resolve(new Map([[name, { value: "cookie" }]])) };
});
vi.mock(import("../../../lib/auth/session"), async (actual) => Object.assign({}, await actual(), { validateSessionToken: whoami }));

const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"B".repeat(21)}A$${"B".repeat(42)}A`;
const FLASH = { label: "Flash", color: "#FF5420", startsOn: "2027-04-01", endsOn: "2027-04-30", style: "flash_sale" };
const staff = new Map<Role, string>();
let departureId = "";
const as = (role: Role) => whoami.mockResolvedValue({ userId: staff.get(role), role });
const db = () => getDb();
const created = async () => (await upsertPromotion(null, FLASH)) as { id: string; version: number };

beforeEach(async () => {
  await db().execute(sql`truncate ${programs}, ${promotions}, ${users} cascade`);
  for (const role of ["marketing", "producto", "administrador"] as const) {
    const [row] = await db().insert(users).values({ email: `${role}@roles.test`, passwordHash: HASH, role }).returning({ id: users.id });
    staff.set(role, row.id);
  }
  const [program] = await db().insert(programs).values({ mtpeCode: 20202, title: "Andes", days: 4, nights: 3 }).returning({ id: programs.id });
  [{ id: departureId }] = await db().insert(departures).values({ programId: program.id, date: "2027-04-15", quotaVisible: true, priceDouble: "500.00" }).returning({ id: departures.id });
  as("administrador");
});

test.each(["marketing", "administrador"] as const)("%s creates and edits a promotion with its version (ADR-005)", async (role) => {
  as(role);
  const { id, version } = await created();
  expect(version).toBe(1);
  expect(await upsertPromotion(id, { ...FLASH, style: "cinta" }, 1)).toEqual({ id, version: 2 });
  expect(await upsertPromotion(id, FLASH, 1)).toEqual({ error: "conflict" });
  expect(await db().select().from(promotions)).toMatchObject([{ style: "cinta", version: 2, updatedBy: staff.get(role) }]);
});

test("producto may not create or edit promotions and nothing is written", async () => {
  const { id } = await created();
  as("producto");
  expect(await upsertPromotion(null, FLASH)).toEqual({ error: "forbidden" });
  expect(await upsertPromotion(id, { ...FLASH, label: "Producto" }, 1)).toEqual({ error: "forbidden" });
  expect(await db().select().from(promotions)).toMatchObject([{ label: "Flash", version: 1 }]);
});

test.each(["producto", "marketing", "administrador"] as const)("%s assigns a promotion to a departure", async (role) => {
  const { id } = await created();
  as(role);
  expect(await assignPromotion([{ id: departureId, version: 1 }], id)).toEqual({ departures: [{ id: departureId, version: 2 }] });
  expect(await db().select({ promotionId: departures.promotionId }).from(departures)).toEqual([{ promotionId: id }]);
});

test.each(["marketing", "producto"] as const)("%s may not preview or confirm deleting a promotion", async (role) => {
  const { id } = await created();
  const preview = await previewDelete("promotion", id);
  as(role);
  expect(await previewDelete("promotion", id)).toEqual({ error: "forbidden" });
  expect(await confirmDelete("promotion", id, preview)).toEqual({ error: "forbidden" });
  expect(await db().$count(promotions)).toBe(1);
});

test("administrador deletes a free promotion in two steps", async () => {
  const { id } = await created();
  const preview = await previewDelete("promotion", id);
  expect(preview).toMatchObject({ counts: { promotions: 1 }, token: expect.any(String) });
  expect(await confirmDelete("promotion", id, preview)).toEqual({ deleted: { promotions: 1 } });
  expect(await db().$count(promotions)).toBe(0);
});

test("administrador gets conflict for a promotion in use, also when assigned or removed between preview and confirm", async () => {
  const { id } = await created();
  const assignedLater = await previewDelete("promotion", id);
  await assignPromotion([{ id: departureId, version: 1 }], id);
  expect(await confirmDelete("promotion", id, assignedLater)).toEqual({ error: "conflict" });
  expect(await previewDelete("promotion", id)).toEqual({ error: "conflict" });

  await assignPromotion([{ id: departureId, version: 2 }], null);
  const removedLater = await previewDelete("promotion", id);
  await db().delete(promotions).where(sql`${promotions.id} = ${id}`);
  expect(await confirmDelete("promotion", id, removedLater)).toEqual({ error: "conflict" });
});
