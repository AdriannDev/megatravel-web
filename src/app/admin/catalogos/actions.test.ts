import { eq } from "drizzle-orm";
import { expect, test, vi } from "vitest";
import { getDb } from "../../../db/client";
import { airlines, mediaAssets, users } from "../../../db/schema";
import { registerTestSchema } from "../../../db/test-schema";
import { validateSessionToken } from "../../../lib/auth/session";
import { upsertCatalogItemAction as save } from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => new Map([["__Host-session", { value: "session" }]]) }));
vi.mock(import("../../../lib/auth/session"), async (load) => ({ ...await load(), validateSessionToken: vi.fn() }));
registerTestSchema();

test("checks permission and resolves only airline images, preserving a logo on unrelated edits", async () => {
  const db = getDb();
  const [actor] = await db.insert(users).values({ role: "producto", email: "airline@example.test", passwordHash: `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A` }).returning();
  const asset = (folder: "aerolineas" | "programas", kind: "image" | "video" = "image") => ({
    kind, folder, source: "r2" as const, title: "Marca", bytes: 42, width: 36, mimeType: kind === "image" ? "image/webp" : "video/mp4",
    objectKey: `develop/${folder}/${crypto.randomUUID()}.${kind === "image" ? "webp" : "mp4"}`, sha256: "b".repeat(64),
  });
  const [first, second, other, video] = await db.insert(mediaAssets).values([
    asset("aerolineas"), asset("aerolineas"), asset("programas"), asset("aerolineas", "video"),
  ]).returning();
  vi.mocked(validateSessionToken).mockResolvedValue({ role: "marketing", userId: actor.id });
  const data = { name: "Aire", logoAssetId: first.id };
  expect(await save("airline", null, data)).toEqual({ error: "forbidden" });
  vi.mocked(validateSessionToken).mockResolvedValue({ role: "producto", userId: actor.id });
  expect(await save("airline", null, { ...data, logoKey: second.objectKey })).toEqual({ error: "validation" });
  for (const logoAssetId of [other.id, video.id, crypto.randomUUID(), "invalid"]) {
    expect(await save("airline", null, { ...data, logoAssetId })).toEqual({ error: "validation" });
  }
  const created = await save("airline", null, data);
  if ("error" in created) throw Error(created.error);
  const { id } = created;
  const logo = async () => (await db.select().from(airlines).where(eq(airlines.id, id)))[0].logoKey;
  expect(await logo()).toBe(first.objectKey);
  expect(await save("airline", id, { name: "Aire Dos" })).toEqual({ id });
  expect(await logo()).toBe(first.objectKey);
  expect(await save("airline", id, { logoAssetId: second.id })).toEqual({ id });
  expect(await logo()).toBe(second.objectKey);
  expect(await save("airline", id, { logoAssetId: null })).toEqual({ id });
  expect(await logo()).toBeNull();
  await db.delete(airlines).where(eq(airlines.id, id));
  expect(await save("airline", id, data)).toEqual({ error: "conflict" });
});
