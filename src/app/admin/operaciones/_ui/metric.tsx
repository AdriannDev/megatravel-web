import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

// Spec 019 UX2: KPI card of the prototype (operaciones-next/components/ui.tsx `Metric`, operations.css `.metric`).
const tones = {
  blue: "bg-mt-blue-soft text-mt-blue",
  green: "bg-emerald-50 text-emerald-800",
  orange: "bg-mt-orange-soft text-mt-orange-ink",
} as const;

export function Metric({ label, value, detail, icon: Icon, tone = "blue" }: {
  label: string;
  value: ReactNode;
  detail: string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
}) {
  return (
    <div className="grid min-w-0 gap-1 rounded-2xl border border-mt-border bg-white px-3.5 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-[630] text-mt-muted">{label}</span>
        <span data-tone={tone} className={`grid size-[30px] shrink-0 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>
      <strong className="text-[28px]/[1.15] font-bold tracking-[-0.04em] text-mt-ink tabular-nums">{value}</strong>
      <small className="text-xs text-mt-muted">{detail}</small>
    </div>
  );
}
