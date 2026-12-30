"use server";

import { randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../../../db/client";
import { users } from "../../../db/schema";
import { LOGIN_PATH } from "../../../lib/auth/dal";
import { hashPassword, verifyPassword } from "../../../lib/auth/password";
import {
  PASSWORD_CHANGE_PATH,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  adminLandingPath,
  createSession,
  deleteSession,
  purgeExpiredSessions,
  redactDbErrors,
} from "../../../lib/auth/session";
import { logServerError } from "../../../lib/log-server-error";

// Contract for the login form: docs/specs/001b-datos-acceso-cms/api.md
export type LoginState = { error: "VALIDATION_ERROR" | "INVALID_CREDENTIALS" } | undefined;

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const ORIGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_ORIGIN_FAILURES = 30;
const MAX_TRACKED_ORIGINS = 10_000;
const originFailures = new Map<string, number[]>();
const EMAIL = /^(?=.{1,254}$)[^\s@]+@[^\s@]+$/;
const PASSWORD = /^[\s\S]{1,1024}$/;

// Unknown emails still pay one argon2id verification, so timing does not reveal which accounts exist.
let dummyHash: Promise<string> | undefined;

function isOriginLimited(ip: string, now: number) {
  const cutoff = now - ORIGIN_WINDOW_MS;
  // Entries are ordered by their latest failure, with the oldest first.
  for (const [origin, attempts] of originFailures) {
    if (attempts[attempts.length - 1] > cutoff) break;
    originFailures.delete(origin);
  }
  const attempts = originFailures.get(ip);
  return attempts?.length === MAX_ORIGIN_FAILURES && attempts[0] > cutoff;
}

function recordOriginFailure(ip: string, now: number) {
  const attempts = originFailures.get(ip) ?? [];
  attempts.push(now);
  if (attempts.length > MAX_ORIGIN_FAILURES) attempts.shift();
  originFailures.delete(ip);
  originFailures.set(ip, attempts);

  if (originFailures.size > MAX_TRACKED_ORIGINS) {
    const oldest = originFailures.keys().next();
    if (!oldest.done) originFailures.delete(oldest.value);
  }
}

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = formData.get("email");
  const password = formData.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (typeof password !== "string" || !EMAIL.test(email) || !PASSWORD.test(password)) {
    return { error: "VALIDATION_ERROR" };
  }

  const ip = (await headers()).get("X-Real-IP") ?? "";
  const trackOrigin = isIP(ip) !== 0;
  if (trackOrigin && isOriginLimited(ip, Date.now())) return { error: "INVALID_CREDENTIALS" };

  const session = await redactDbErrors("login", () => authenticate(email, password));
  if (!session) {
    if (trackOrigin) recordOriginFailure(ip, Date.now());
    return { error: "INVALID_CREDENTIALS" };
  }

  await purgeExpiredSessions().catch((error) => logServerError("purgeExpiredSessions", error, undefined));
  (await cookies()).set(SESSION_COOKIE, session.token, { ...SESSION_COOKIE_OPTIONS, expires: session.expiresAt });
  redirect(session.mustChangePassword ? PASSWORD_CHANGE_PATH : adminLandingPath(session.role));
}

async function authenticate(email: string, password: string) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email));
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user) return null;

  // Serialize with password resets and deactivation before accepting the credential or counting a failure.
  const now = Date.now();
  const unlocked = and(
    eq(users.id, user.id),
    eq(users.active, true),
    eq(users.passwordHash, user.passwordHash),
    or(isNull(users.lockedUntil), lte(users.lockedUntil, new Date(now))),
  );

  if (!valid) {
    await db
      .update(users)
      .set({
        failedAttempts: sql`${users.failedAttempts} + 1`,
        lockedUntil: sql`case when ${users.failedAttempts} + 1 >= ${MAX_FAILED_ATTEMPTS} then ${new Date(now + LOCK_MS)} else ${users.lockedUntil} end`,
      })
      .where(unlocked);
    return null;
  }

  return db.transaction(async (tx) => {
    const [reset] = await tx
      .update(users)
      .set({
        failedAttempts: 0,
        lockedUntil: null,
        lastLoginAt: sql`case when ${users.mustChangePassword} then ${users.lastLoginAt} else ${new Date(now).toISOString()}::timestamptz end`,
      })
      .where(unlocked)
      .returning({ id: users.id, role: users.role, mustChangePassword: users.mustChangePassword });
    if (!reset) return null;
    return { ...await createSession(reset.id, tx), role: reset.role, mustChangePassword: reset.mustChangePassword };
  });
}

// Only a valid session logs out (§8): deleteSession skips expired rows, so nothing else is written (R7).
export async function logout(): Promise<never> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token || !(await deleteSession(token))) redirect(LOGIN_PATH);
  // __Host- cookies are only replaced when the deletion carries the same Secure and Path attributes.
  store.delete({ name: SESSION_COOKIE, ...SESSION_COOKIE_OPTIONS });
  redirect(LOGIN_PATH);
}
