import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PASSWORD_CHANGE_PATH, type Role, type Session, SESSION_COOKIE, validateSessionToken } from "./session";

// Server-only by convention (spec 001b §6): never import from a "use client" module.

export const LOGIN_PATH = "/admin/login";

// Next's forbidden() needs experimental.authInterrupts; until then the DAL throws its own error.
export class ForbiddenError extends Error {
  readonly code = "FORBIDDEN";
  override name = "ForbiddenError";
}

export async function verifySession(options?: { passwordChangeOnly: true }): Promise<Session> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (!session) redirect(LOGIN_PATH);
  if (options?.passwordChangeOnly) {
    if (!session.mustChangePassword) redirect("/admin");
  } else if (session.mustChangePassword) {
    redirect(PASSWORD_CHANGE_PATH);
  }
  return session;
}

export async function requireRole(...roles: Role[]): Promise<Session> {
  const session = await verifySession();
  if (!roles.includes(session.role)) throw new ForbiddenError("FORBIDDEN");
  return session;
}
