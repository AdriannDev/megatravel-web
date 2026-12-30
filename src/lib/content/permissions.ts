import { requireRole } from "../auth/dal";
import type { Role, Session } from "../auth/session";

// Spec 014 R2: Ventas and Reservas have read-only access to the CMS.
export const PERMISSIONS = {
  "programs.write": ["producto", "administrador"],
  "programs.state": ["producto", "administrador"],
  "departures.write": ["producto", "administrador"],
  "departures.state": ["producto", "administrador"],
  "rates.write": ["producto", "administrador"],
  "operations.view": ["producto", "administrador", "marketing", "reservas", "ventas"],
  "operations.write": ["producto", "administrador"],
  "operations.movements": ["producto", "reservas", "administrador"],
  "operations.state": ["producto", "administrador"],
  "bookings.view": ["producto", "reservas", "ventas", "administrador"],
  "bookings.write": ["reservas", "administrador"],
  "operations.alerts.read": ["producto", "administrador", "marketing", "reservas", "ventas"],
  "taxonomies.write": ["producto", "administrador"],
  "promotions.assign": ["producto", "administrador"],
  "settings.write": ["administrador"],
  "users.manage": ["administrador"],
  "audit.read": ["producto", "administrador"],
  // Spec 014 D5 extends banner and Mega Blog writes to Producto.
  "media.read": ["administrador", "producto", "marketing", "ventas", "reservas"],
  "media.write": ["marketing", "producto", "administrador"],
  "media.delete": ["administrador"],
  "program_media.write": ["marketing", "producto", "administrador"],
  "banners.write": ["marketing", "producto", "administrador"],
  "banners.state": ["marketing", "producto", "administrador"],
  "blog.sync": ["marketing", "producto", "administrador"],
  // Spec 013 R2 (002 R8): promotions are created and edited by Marketing and Administrador; deleting is Administrador only.
  "promotions.write": ["marketing", "administrador"],
} as const satisfies Record<string, readonly Role[]>;

export type Action = keyof typeof PERMISSIONS;

export function can(action: Action, role: Role): boolean {
  const allowed: readonly Role[] = PERMISSIONS[action];
  return allowed.includes(role);
}

/** Session of a user allowed to do `action`; redirects to login without a session, throws ForbiddenError otherwise. */
export function assertCan(action: Action): Promise<Session> {
  return requireRole(...PERMISSIONS[action]);
}
