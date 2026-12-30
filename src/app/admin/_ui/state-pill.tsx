/**
 * StatePill — state of a departure, program, banner or promotion (spec 018 UX2, R5; prototype status chips).
 *
 * Props:
 * - `state`: "publicado" | "borrador" | "retirado" | "oculto" | "agotada" | "cerrada".
 *   «agotada» reads «Agotada · oculta en la web» and «cerrada» reads «Cerrada en Operaciones» (D1).
 * - `className?` (string): extra classes, e.g. margins.
 *
 * Always icon + text, never color alone (UX7). `STATE_LABELS` gives the texts for filters and `aria-label`s.
 */
import { Ban, CircleCheck, EyeOff, Lock, PencilLine, Undo2, type LucideIcon } from "lucide-react";
import { pill } from "./styles";

export type PillState = "publicado" | "borrador" | "retirado" | "oculto" | "agotada" | "cerrada";

const STATES: Record<PillState, { label: string; icon: LucideIcon; tone: string }> = {
  publicado: { label: "Publicado", icon: CircleCheck, tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  borrador: { label: "Borrador", icon: PencilLine, tone: "border-slate-200 bg-slate-100 text-slate-700" },
  retirado: { label: "Retirado", icon: Undo2, tone: "border-rose-200 bg-rose-50 text-rose-700" },
  oculto: { label: "Oculto", icon: EyeOff, tone: "border-mt-border-strong bg-white text-mt-secondary" },
  agotada: { label: "Agotada · oculta en la web", icon: Ban, tone: "border-amber-200 bg-amber-50 text-amber-800" },
  cerrada: { label: "Cerrada en Operaciones", icon: Lock, tone: "border-mt-ink/20 bg-mt-ink text-white" },
};

export const STATE_LABELS = Object.fromEntries(
  Object.entries(STATES).map(([state, { label }]) => [state, label]),
) as Record<PillState, string>;

export function StatePill({ state, className = "" }: { state: PillState; className?: string }) {
  const { label, icon: Icon, tone } = STATES[state];
  return (
    <span className={`${pill} ${tone} ${className}`}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
