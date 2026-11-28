import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { type Role, type Session, SESSION_COOKIE, validateSessionToken } from "./session";

// Server-only by convention (spec 001b §6): never import from a "use client" module.

export const LOGIN_PATH = "/admin/login";

// Next's forbidden() needs experimental.authInterrupts; until then the DAL throws its own error.
export class ForbiddenError extends Error {
  readonly code = "FORBIDDEN";

  constructor() {
    super("FORBIDDEN");
    this.name = "ForbiddenError";
  }
}

export async function verifySession(): Promise<Session> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (!session) redirect(LOGIN_PATH);
  return session;
}

export async function requireRole(...roles: Role[]): Promise<Session> {
  const session = await verifySession();
  if (!roles.includes(session.role)) throw new ForbiddenError();
  return session;
}
