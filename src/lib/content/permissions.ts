import { requireRole } from "../auth/dal";
import type { Role, Session } from "../auth/session";

// Server-only. Spec 002 R7 (RF-25 to RF-27): Marketing never writes catalog content.
export const PERMISSIONS = {
  "programs.write": ["producto", "administrador"],
  "programs.state": ["producto", "administrador"],
  "departures.write": ["producto", "administrador"],
  "departures.state": ["producto", "administrador"],
  "rates.write": ["producto", "administrador"],
  "quotas.write": ["producto", "administrador"],
  "taxonomies.write": ["producto", "administrador"],
} as const satisfies Record<string, readonly Role[]>;

export type Action = keyof typeof PERMISSIONS;

/** Session of a user allowed to do `action`; redirects to login without a session, throws ForbiddenError otherwise. */
export function assertCan(action: Action): Promise<Session> {
  return requireRole(...PERMISSIONS[action]);
}
