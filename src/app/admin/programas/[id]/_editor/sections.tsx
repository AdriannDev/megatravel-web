import { Calendar, Camera, CheckCircle2, Circle, Compass, Image as ImageIcon, Link2, ListChecks, Map, Plane, Table, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Completeness } from "../../../../../lib/content/completeness";

/**
 * The 9 sections of the program editor (spec 018 §2, brechas §1.3), in completeness order.
 * Each key is the value of `?seccion=` in `/admin/programas/[id]?seccion=<key>`:
 * general · departures · media-resources · includes · itinerary · tables · optionals · passengers · related-conditions.
 * Without `?seccion=` (or with an unknown key) the editor opens `general`.
 */
export type SectionKey = keyof Completeness["sections"];
type Status = Completeness["sections"][SectionKey];

export const SECTIONS: { key: SectionKey; title: string; description: string; icon: LucideIcon }[] = [
  { key: "general", title: "Datos, ruta y vuelo", icon: Plane,
    description: "Alimenta el encabezado de la ficha, las etiquetas de duración, países y ciudades y el bloque de vuelo incluido." },
  { key: "departures", title: "Salidas y cupos", icon: Calendar,
    description: "Fechas, precios y cupos de cada salida. El cupo cambia como movimiento de Operaciones con motivo." },
  { key: "media-resources", title: "Galería, video y archivos", icon: ImageIcon,
    description: "Imagen principal, galería, reel y recursos descargables de la ficha." },
  { key: "includes", title: "Incluye y no incluye", icon: ListChecks, description: "Servicios incluidos, no incluidos y recurso visual." },
  { key: "itinerary", title: "Itinerario día a día", icon: Map, description: "Un bloque por día del viaje." },
  { key: "tables", title: "Hoteles, tarifas y suplementos", icon: Table, description: "Tablas de hoteles, tarifas y suplementos con sus notas." },
  { key: "optionals", title: "Tours opcionales", icon: Compass, description: "Tours del catálogo y opcionales propios del programa." },
  { key: "passengers", title: "Experiencias de pasajeros", icon: Camera, description: "Fotos de pasajeros del programa." },
  { key: "related-conditions", title: "Relacionados y condiciones", icon: Link2, description: "Programas relacionados («Sigue explorando»), condiciones y aviso legal de la ficha." },
];

const GROUPS: { label: string; keys: SectionKey[] }[] = [
  { label: "Datos comerciales", keys: ["general", "departures", "tables"] },
  { label: "Contenido del viaje", keys: ["media-resources", "includes", "itinerary", "optionals"] },
  { label: "Contenido complementario", keys: ["passengers", "related-conditions"] },
];

const STATUS: Record<Status, string> = { complete: "completa", partial: "parcial", empty: "pendiente" };

export const isSectionKey = (value: unknown): value is SectionKey => SECTIONS.some(({ key }) => key === value);
const sectionOf = (key: SectionKey) => SECTIONS.find((section) => section.key === key)!;
export const sectionHref = (key: SectionKey) => `?seccion=${key}`;

function StatusIcon({ status, active }: { status: Status; active: boolean }) {
  if (status === "complete") return <CheckCircle2 className={`size-4 shrink-0 ${active ? "text-emerald-300" : "text-emerald-600"}`} aria-hidden="true" />;
  if (status === "partial") return <span className="size-2.5 shrink-0 rounded-full bg-mt-orange" aria-hidden="true" />;
  return <Circle className={`size-3.5 shrink-0 ${active ? "text-white/60" : "text-mt-border-strong"}`} aria-hidden="true" />;
}

/** Grouped side menu (lg) and `select` with optgroups (smaller screens); `go` shows one section and updates `?seccion=`. */
export function SectionNav({ active, sections, go }: {
  active: SectionKey; sections: Completeness["sections"]; go: (key: SectionKey, focus: boolean) => void;
}) {
  return <>
    <label className="grid gap-1.5 text-xs font-bold text-mt-secondary lg:hidden">Sección de la ficha
      <select className="min-h-11 w-full rounded-xl border border-mt-border-strong bg-white px-3 py-2 text-sm text-mt-ink" value={active}
        onChange={(event) => go(event.currentTarget.value as SectionKey, false)}>
        {GROUPS.map((group) => <optgroup key={group.label} label={group.label}>
          {group.keys.map((key) => <option key={key} value={key}>{sectionOf(key).title} · {STATUS[sections[key]]}</option>)}
        </optgroup>)}
      </select>
    </label>
    <nav aria-label="Secciones de la ficha" className="hidden gap-3 rounded-2xl border border-mt-border bg-white p-2.5 lg:sticky lg:top-40 lg:grid">
      {GROUPS.map((group) => <div key={group.label} className="grid gap-1">
        <h2 className="px-3 py-1 text-xs font-bold tracking-wider text-mt-muted uppercase">{group.label}</h2>
        <ul className="grid gap-1">{group.keys.map((key) => {
          const { title, icon: Icon } = sectionOf(key);
          const current = key === active;
          return <li key={key}><a href={sectionHref(key)} aria-current={current ? "page" : undefined}
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
              event.preventDefault();
              go(key, true);
            }}
            className={`flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
              current ? "bg-mt-blue text-white shadow-xs" : "text-mt-secondary hover:bg-mt-canvas hover:text-mt-blue"}`}>
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon className={`size-4 shrink-0 ${current ? "text-white" : "text-mt-muted"}`} aria-hidden="true" />{title}<span className="sr-only">, {STATUS[sections[key]]}</span>
            </span>
            <StatusIcon status={sections[key]} active={current} />
          </a></li>;
        })}</ul>
      </div>)}
    </nav>
  </>;
}

/** Card of one section: heading (focus target when the menu changes section) and the prototype description. */
export function SectionCard({ sectionKey, hidden, actions, children }: {
  sectionKey: SectionKey; hidden: boolean; actions?: ReactNode; children: ReactNode;
}) {
  const { title, description } = sectionOf(sectionKey);
  return <section hidden={hidden} aria-labelledby={`seccion-${sectionKey}`} data-section={sectionKey}
    className="grid min-w-0 gap-6 rounded-2xl border border-mt-border bg-white p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-mt-border pb-4">
      <div className="min-w-0">
        <h2 id={`seccion-${sectionKey}`} tabIndex={-1} className="text-lg font-extrabold text-mt-ink">{title}</h2>
        <p className="mt-0.5 text-xs text-mt-muted">{description}</p>
      </div>
      {actions}
    </div>
    {children}
  </section>;
}
