import { useId, type ReactNode } from "react";

// Spec 019 UX2: panel of the prototype (operaciones-next/components/ui.tsx `Panel`, operations.css `.panel`).
// `subtitle` is optional and additive to the plan's contract: every prototype panel but one carries it.
export function Panel({ title, subtitle, actions, children }: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-2xl border border-mt-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-[15px] py-[13px]">
        <div>
          <h2 id={id} className="font-heading text-base font-[740] tracking-[-0.025em] text-mt-ink">{title}</h2>
          {subtitle && <p className="mt-[3px] text-xs text-mt-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
