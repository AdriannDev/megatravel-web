/**
 * PageHeader — header of each CMS screen (spec 018 UX2, UX5; prototype: eyebrow, h1, description and actions).
 *
 * Props:
 * - `title` (string): the page `<h1>`.
 * - `id?` (string): id of the `<h1>`, which gets `tabIndex=-1` so flows can move focus to it (e.g. «titulo-programas»).
 * - `eyebrow?` (string): small uppercase line above the title, e.g. «Campañas comerciales».
 * - `description?` (ReactNode): one sentence under the title.
 * - `actions?` (ReactNode): buttons or links on the right (they wrap under the title on narrow screens).
 * - `readOnly?` (boolean): shows the «Solo lectura» pill next to the title for roles that cannot edit (UX5).
 */
import { Eye } from "lucide-react";
import type { ReactNode } from "react";
import { pill } from "./styles";

type PageHeaderProps = {
  title: string;
  id?: string;
  eyebrow?: string;
  description?: ReactNode;
  actions?: ReactNode;
  readOnly?: boolean;
};

export function PageHeader({ title, id, eyebrow, description, actions, readOnly = false }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-3xl">
        {eyebrow && <p className="text-xs font-bold tracking-[0.14em] text-mt-secondary uppercase">{eyebrow}</p>}
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 id={id} tabIndex={id ? -1 : undefined} className="text-2xl font-extrabold text-mt-ink">{title}</h1>
          {readOnly && (
            <span className={`${pill} border-mt-border-strong bg-white text-mt-secondary`}>
              <Eye className="size-3.5" aria-hidden="true" />
              Solo lectura
            </span>
          )}
        </div>
        {description && <p className="mt-1 text-sm text-mt-secondary">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
