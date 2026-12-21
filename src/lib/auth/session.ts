import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lte } from "drizzle-orm";
import { getDb } from "../../db/client";
import { sessions, users } from "../../db/schema";
import { getDbErrorCode } from "../db-error-code";

// Server-only by convention (spec 001b §6): never import from a "use client" module.

export const SESSION_COOKIE = "__Host-session";
export const SESSION_COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;
export const PASSWORD_CHANGE_PATH = "/admin/cambiar-contrasena";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export type Role = (typeof users.$inferSelect)["role"];
export type Session = { userId: string; role: Role; mustChangePassword?: true };
type Db = Pick<ReturnType<typeof getDb>, "insert">;

export function adminLandingPath(role: Role) {
  return role === "reservas" || role === "ventas" ? "/admin/operaciones" : "/admin";
}

// The row id is the SHA-256 of the token, so a database leak does not yield usable cookies (ADR-003).
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Drizzle errors embed query params (emails, hashes, session ids). Keep only a recognized code (R10).
export async function redactDbErrors<T>(operation: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
      const code = getDbErrorCode(error);
      const redacted = new Error(`${operation}: database error${code ? ` ${code}` : ""}`);
      throw code ? Object.assign(redacted, { code }) : redacted;
  }
}

export async function createSession(userId: string, db: Db = getDb()) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function purgeExpiredSessions() {
  await getDb().delete(sessions).where(lte(sessions.expiresAt, new Date()));
}

export function validateSessionToken(token: string): Promise<Session | null> {
  return redactDbErrors("validateSession", async () => {
    const id = hashToken(token);
    const [row] = await getDb()
      .select({
        userId: sessions.userId,
        role: users.role,
        expiresAt: sessions.expiresAt,
        active: users.active,
        mustChangePassword: users.mustChangePassword,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.id, id));
    if (!row) return null;
    if (row.expiresAt.getTime() <= Date.now()) {
      await getDb().delete(sessions).where(eq(sessions.id, id));
      return null;
    }
    if (!row.active) return null;
    const session = { userId: row.userId, role: row.role };
    return row.mustChangePassword ? { ...session, mustChangePassword: true } : session;
  });
}

export function deleteSession(token: string) {
  return redactDbErrors("deleteSession", async () => {
    const live = and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date()));
    return (await getDb().delete(sessions).where(live).returning({ id: sessions.id })).length > 0;
  });
}
