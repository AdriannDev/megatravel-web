import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "../../db/client";
import { sessions, users } from "../../db/schema";

// Server-only by convention (spec 001b §6): never import from a "use client" module.

export const SESSION_COOKIE = "__Host-session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export type Role = (typeof users.$inferSelect)["role"];
export type Session = { userId: string; role: Role };
type Db = Pick<ReturnType<typeof getDb>, "insert">;

// The row id is the SHA-256 of the token, so a database leak does not yield usable cookies (ADR-003).
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Drizzle errors embed query params (emails, hashes, session ids); keep only the SQLSTATE (R10).
export async function redactDbErrors<T>(operation: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    const code = (error as { cause?: { code?: unknown } }).cause?.code;
    throw new Error(`${operation}: database error${typeof code === "string" ? ` ${code}` : ""}`);
  }
}

export async function createSession(userId: string, db: Db = getDb()) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export function validateSessionToken(token: string): Promise<Session | null> {
  return redactDbErrors("validateSession", async () => {
    const id = hashToken(token);
    const [row] = await getDb()
      .select({ userId: sessions.userId, role: users.role, expiresAt: sessions.expiresAt })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.id, id));
    if (!row) return null;
    if (row.expiresAt.getTime() <= Date.now()) {
      await getDb().delete(sessions).where(eq(sessions.id, id));
      return null;
    }
    return { userId: row.userId, role: row.role };
  });
}

export function deleteSession(token: string) {
  return redactDbErrors("deleteSession", async () => {
    const live = and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date()));
    return (await getDb().delete(sessions).where(live).returning({ id: sessions.id })).length > 0;
  });
}
