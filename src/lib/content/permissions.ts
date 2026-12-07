import { requireRole } from "../auth/dal";
import type { Role, Session } from "../auth/session";

// Server-only. Spec 002 R7 (RF-25 to RF-27): Marketing never writes catalog content.
// Spec 005 R7: Producto never writes banners or syncs the Mega Blog.
export const PERMISSIONS = {
  "programs.write": ["producto", "administrador"],
  "programs.state": ["producto", "administrador"],
  "departures.write": ["producto", "administrador"],
  "departures.state": ["producto", "administrador"],
  "rates.write": ["producto", "administrador"],
  "quotas.write": ["producto", "administrador"],
  "taxonomies.write": ["producto", "administrador"],
  // Spec 005 R7: media library and program media for every role; banners and the Mega Blog for Marketing and Administrador.
  "media.write": ["marketing", "producto", "administrador"],
  "program_media.write": ["marketing", "producto", "administrador"],
  "banners.write": ["marketing", "administrador"],
  "banners.state": ["marketing", "administrador"],
  "blog.sync": ["marketing", "administrador"],
  // Spec 013 R2 (002 R8): promotions are created and edited by Marketing and Administrador; deleting is Administrador only.
  "promotions.write": ["marketing", "administrador"],
} as const satisfies Record<string, readonly Role[]>;

export type Action = keyof typeof PERMISSIONS;

/** Session of a user allowed to do `action`; redirects to login without a session, throws ForbiddenError otherwise. */
export function assertCan(action: Action): Promise<Session> {
  return requireRole(...PERMISSIONS[action]);
}
