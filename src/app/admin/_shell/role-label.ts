import type { Role } from "@/lib/auth/session";

const ROLE_LABELS: Record<Role, string> = {
  administrador: "Administrador",
  producto: "Producto",
  marketing: "Marketing",
  ventas: "Ventas",
  reservas: "Reservas",
};

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}
