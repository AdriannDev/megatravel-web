"use server";

import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../../../db/client";
import { sessions, users } from "../../../db/schema";
import { recordCmsAudit } from "../../../lib/admin/audit";
import { LOGIN_PATH, verifySession } from "../../../lib/auth/dal";
import { hashPassword, verifyPassword } from "../../../lib/auth/password";
import { createSession, hashToken, redactDbErrors, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "../../../lib/auth/session";

export type RequiredPasswordState = { error: "validation" | "conflict" } | undefined;

export async function changeRequiredPasswordAction(
  _previous: RequiredPasswordState,
  formData: FormData,
): Promise<RequiredPasswordState> {
  const { userId } = await verifySession({ passwordChangeOnly: true });
  const password = formData.get("password");
  if (typeof password !== "string" || password.length < 15 || password.length > 1024 || password !== formData.get("confirmation")) {
    return { error: "validation" };
  }
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) redirect(LOGIN_PATH);

  const result = await redactDbErrors("changeRequiredPassword", async () => {
    const db = getDb();
    const pending = and(eq(users.id, userId), eq(users.active, true), eq(users.mustChangePassword, true));
    const [user] = await db.select({ passwordHash: users.passwordHash }).from(users).where(pending);
    if (!user) return { error: "conflict" } as const;
    if (await verifyPassword(password, user.passwordHash)) return { error: "validation" } as const;
    const passwordHash = await hashPassword(password);

    return db.transaction(async (tx) => {
      // Lock the credential before the session, as in account mutations. Recheck both after hashing.
      const [current] = await tx.select({ id: users.id }).from(users)
        .where(and(pending, eq(users.passwordHash, user.passwordHash))).for("update");
      if (!current) return { error: "conflict" } as const;
      const [live] = await tx.select({ expiresAt: sessions.expiresAt }).from(sessions).where(and(
        eq(sessions.id, hashToken(token)), eq(sessions.userId, userId),
      )).for("update");
      if (!live || live.expiresAt.getTime() <= Date.now()) return { error: "conflict" } as const;

      await tx.update(users).set({
        passwordHash, mustChangePassword: false, failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date(),
      }).where(eq(users.id, userId));
      await tx.delete(sessions).where(eq(sessions.userId, userId));
      const session = await createSession(userId, tx);
      await recordCmsAudit(tx, { actor: userId, action: "contrasena", entity: "user", entityId: userId });
      return session;
    });
  });

  if ("error" in result) return result;
  store.set(SESSION_COOKIE, result.token, { ...SESSION_COOKIE_OPTIONS, expires: result.expiresAt });
  redirect("/admin");
}
