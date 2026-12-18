// Spec 019 D7: views of the departure detail as route segments. Pure, so client components can import it.
export const VIEWS = ["pasajeros", "anulados", "notas", "movimientos", "datos", "plazos"] as const;
export type FichaView = (typeof VIEWS)[number];

export const detailPath = (departureId: string, view?: FichaView) =>
  `/admin/operaciones/salidas/${encodeURIComponent(departureId)}${view ? `/${view}` : ""}`;
