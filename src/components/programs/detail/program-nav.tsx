"use client";

/**
 * ProgramNav — sticky section navigation of the program page (UX7, brechas D10, prototype `App.tsx` ProgramNav).
 * Task 3 places it right after the presentation header and before `DeparturesCalendar`. Hidden at ≤ 760 px and in print.
 *
 * Props:
 * - `title` (string), `code` (number): program title and MTPE code shown on the left.
 * - `sections` ({ id, label }[]): only the sections that are rendered, in page order (e.g. Salidas, Incluye, Itinerario,
 *   Tarifas, Opcionales, Experiencias, Relacionados). Each `id` must be the id of its section element.
 * - `bookingUrl` (string | null): «Reservar» target; without a safe HTTPS URL it goes to `#salidas`.
 *
 * The active anchor (`aria-current="location"`) is the last section whose top is at or above 145 px, measured on a
 * passive scroll listener throttled with `requestAnimationFrame`.
 */
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { safeHttpsUrl } from "../../../lib/content/format";
import { formatMtpe } from "../../../lib/content/mtpe";
import { buttonOrange, container } from ".";

type ProgramNavProps = {
  title: string;
  code: number;
  sections: { id: string; label: string }[];
  bookingUrl: string | null;
};

const ACTIVE_TOP_PX = 145;

export function ProgramNav({ title, code, sections, bookingUrl }: ProgramNavProps) {
  const ids = sections.map(({ id }) => id).join(" ");
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const order = ids.split(" ");
    let frame = 0;
    function measure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const passed = order.findLast((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= ACTIVE_TOP_PX);
        setActive(passed ?? order[0]);
      });
    }
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("scroll", measure);
      cancelAnimationFrame(frame);
    };
  }, [ids]);

  return (
    <div className="sticky top-0 z-20 border-b border-home-ink-body bg-home-surface shadow-detail-sticky max-[760px]:hidden print:hidden">
      <div className={`${container} grid min-h-16 grid-cols-[minmax(0,1fr)_auto_minmax(135px,.6fr)] items-center gap-3 max-[1180px]:grid-cols-[minmax(0,1fr)_auto]`}>
        <div className="grid gap-[3px] py-2 max-[1180px]:hidden">
          <strong title={title} className="line-clamp-2 text-[13px] leading-tight text-home-ink">{title}</strong>
          <span className="text-[11px] leading-tight text-home-catalog-muted">{formatMtpe(code)}</span>
        </div>
        <nav aria-label="Secciones del programa" className="flex min-w-0 items-stretch overflow-x-auto [scrollbar-width:none]">
          {sections.map(({ id, label }) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}
              className={`flex min-h-16 items-center whitespace-nowrap border-b-[3px] border-transparent px-[clamp(10px,1.2vw,16px)] pt-[3px] text-sm font-semibold text-home-ink-body transition-colors
                hover:text-home-blue aria-[current]:border-home-blue aria-[current]:text-home-blue motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-home-navy`}>
              {label}
            </a>
          ))}
        </nav>
        <a href={safeHttpsUrl(bookingUrl) ?? "#salidas"} className={`${buttonOrange} min-w-[135px] justify-self-end`}>
          Reservar<ArrowRight aria-hidden="true" size={16} />
        </a>
      </div>
    </div>
  );
}
