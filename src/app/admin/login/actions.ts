"use server";

import { randomBytes } from "node:crypto";
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../../../db/client";
import { users } from "../../../db/schema";
import { LOGIN_PATH } from "../../../lib/auth/dal";
import { hashPassword, verifyPassword } from "../../../lib/auth/password";
import {
  SESSION_COOKIE,
  createSession,
  deleteSession,
  redactDbErrors,
} from "../../../lib/auth/session";

// Contract for the login form: docs/specs/001b-datos-acceso-cms/api.md
export type LoginState = { error: "VALIDATION_ERROR" | "INVALID_CREDENTIALS" } | undefined;

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 1024;
const EMAIL = /^[^\s@]+@[^\s@]+$/;
const COOKIE = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;

// Unknown emails still pay one argon2id verification, so timing does not reveal which accounts exist.
let dummyHash: Promise<string> | undefined;

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = formData.get("email");
  const password = formData.get("password");
  if (typeof rawEmail !== "string" || typeof password !== "string") {
    return { error: "VALIDATION_ERROR" };
  }
  const email = rawEmail.trim().toLowerCase();
  if (
    email.length > MAX_EMAIL_LENGTH ||
    !EMAIL.test(email) ||
    password.length === 0 ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return { error: "VALIDATION_ERROR" };
  }

  const session = await redactDbErrors("login", () => authenticate(email, password));
  if (!session) return { error: "INVALID_CREDENTIALS" };

  (await cookies()).set(SESSION_COOKIE, session.token, { ...COOKIE, expires: session.expiresAt });
  redirect("/admin");
}

async function authenticate(email: string, password: string) {
  const db = getDb();
  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email));
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user) return null;

  // Locked accounts match no row: they neither log in nor accumulate failures (R6).
  const now = Date.now();
  const unlocked = and(
    eq(users.id, user.id),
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
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(unlocked)
      .returning({ id: users.id });
    return reset ? createSession(reset.id, tx) : null;
  });
}

export async function logout(): Promise<never> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);
  // __Host- cookies are only replaced when the deletion carries the same Secure and Path attributes.
  store.delete({ name: SESSION_COOKIE, ...COOKIE });
  redirect(LOGIN_PATH);
}
