import type { AlertLevel } from "../../../../lib/operations/rules";

// Spec 019 UX3, from operaciones-next/lib/operations.ts `levels` and operations.css `[data-alert-level]`.
export const alertLevels = {
  black: { label: "Negra", range: "1 día o más después del límite", action: "Revisar devolución vencida" },
  red: { label: "Roja", range: "De 0 a 20 días antes del límite", action: "Revisar devolución o reducción" },
  amber: { label: "Ámbar", range: "De 21 a 60 días antes del límite", action: "Acelerar ventas" },
  gray: { label: "Gris", range: "De 61 a 120 días antes del límite", action: "Dar seguimiento" },
  outside: { label: "Fuera de alerta", range: "Más de 120 días", action: "Programada" },
  missing: { label: "Sin fecha límite", range: "", action: "Completar el plazo" },
  done: { label: "Atendida", range: "", action: "Gestión registrada" },
} as const satisfies Record<AlertLevel, { label: string; range: string; action: string }>;

/** Fill and AA text pair of each level (literal classes so Tailwind generates them). */
export const alertTone = {
  black: "bg-mt-alert-black text-mt-alert-black-ink",
  red: "bg-mt-alert-red text-mt-alert-red-ink",
  amber: "bg-mt-alert-amber text-mt-alert-amber-ink",
  gray: "bg-mt-alert-gray text-mt-alert-gray-ink",
  outside: "bg-mt-alert-outside text-mt-alert-outside-ink",
  missing: "bg-mt-alert-missing text-mt-alert-missing-ink",
  done: "bg-mt-alert-done text-mt-alert-done-ink",
} as const satisfies Record<AlertLevel, string>;

/** «Vence hoy», «En N días» or «Venció hace N días» (prototype `remaining`). */
export function remainingLabel(days: number) {
  if (days === 0) return "Vence hoy";
  const unit = Math.abs(days) === 1 ? "día" : "días";
  return days < 0 ? `Venció hace ${Math.abs(days)} ${unit}` : `En ${days} ${unit}`;
}

/** UX3: the level always reads as text, with the remaining days when there is a due date. */
export function AlertLevelBadge({ level, daysLeft }: { level: AlertLevel; daysLeft: number | null }) {
  return (
    <span data-alert-level={level} className={`grid h-full place-content-center gap-0.5 px-2 py-1.5 text-center ${alertTone[level]}`}>
      <strong className="text-xs/tight font-[750]">{alertLevels[level].label}</strong>
      {daysLeft !== null && level !== "done" && <small className="text-xs/tight">{remainingLabel(daysLeft)}</small>}
    </span>
  );
}
