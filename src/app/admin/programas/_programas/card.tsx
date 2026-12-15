import { Calendar, CheckCircle2, Clock, Eye, PencilLine } from "lucide-react";
import Link from "next/link";
import { AirlineName, CountryName } from "../../../../components/programs/country-airline";
import type { ProgramListItem } from "../../../../lib/content/editor";
import { formatUsd } from "../../../../lib/content/format";
import { formatMtpe } from "../../../../lib/content/mtpe";
import { SafeImage } from "../../_ui/safe-image";
import { StatePill } from "../../_ui/state-pill";
import { buttonPrimary } from "../../_ui/styles";
import DeleteProgram from "./delete";
import NewProgram from "./new";

/** Regional-indicator flag from an ISO 3166-1 alpha-2 code (spec 018 D4), as on the public detail page. */
export function flagEmoji(iso2: string | null) {
  if (!iso2 || !/^[a-z]{2}$/i.test(iso2)) return "🌍";
  return String.fromCodePoint(...[...iso2.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Horizontal program card of the prototype (`ProgramsListView.tsx:139-275`), without «Word» (spec 011). */
export function ProgramCard({ program, canWrite, canDelete, nextId }: {
  program: ProgramListItem; canWrite: boolean; canDelete: boolean; nextId?: string;
}) {
  const { id, title, mtpeCode, completeness } = program;
  const href = `/admin/programas/${id}`;
  const code = formatMtpe(mtpeCode);
  const complete = completeness.ready === 9;
  const partial = Object.values(completeness.sections).filter((status) => status === "partial").length;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-mt-border bg-white transition hover:border-mt-blue/60 hover:shadow-md sm:flex-row">
      <div className="relative h-44 shrink-0 bg-slate-100 sm:h-auto sm:w-44">
        <SafeImage src={program.cardImage?.url} alt={program.cardImage?.alt || `Imagen de ${title}`} fallbackLabel={code}
          className="size-full object-cover" />
        <span className="absolute top-2.5 left-2.5 rounded-md bg-mt-blue/95 px-2 py-0.5 font-mono text-xs font-bold text-white shadow">{code}</span>
        <span className="absolute bottom-2.5 left-2.5 rounded bg-mt-blue px-2 py-0.5 text-xs font-extrabold tracking-wide text-white uppercase">
          {program.days}D / {program.nights}N
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="min-w-0">
              <Link id={`programa-${id}`} href={href}
                className="relative block font-heading text-[15.5px]/snug font-extrabold text-mt-ink break-words after:absolute after:inset-x-0 after:-inset-y-3 hover:text-mt-blue">
                <span className="line-clamp-2">{title}</span></Link>
            </h2>
            <StatePill state={program.state} className="shrink-0" />
          </div>

          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-mt-secondary">
            {program.countries.map(({ name, iso2 }) => (
              <span key={name} className="inline-flex items-center gap-1 rounded-md border border-mt-border bg-mt-canvas px-2 py-0.5 font-medium">
                <CountryName name={name} iso2={iso2} />
              </span>
            ))}
            {program.airlines?.map((airline) => <AirlineName key={airline.name} {...airline} />)}
            <span className="text-mt-muted">{program.countries.length > 0 && "· "}{plural(program.cities.length, "ciudad", "ciudades")}</span>
          </p>

          {program.cardPromotions.length > 0 && (
            <ul aria-label="Promociones destacadas" className="mt-3 flex flex-wrap gap-1.5">
              {program.cardPromotions.map((promotion) => (
                <li key={promotion.id} className="inline-flex items-center gap-1.5 rounded-md bg-mt-orange-soft px-2 py-1 text-xs font-bold text-mt-orange-ink">
                  <span aria-hidden="true" className="size-2 rounded-full ring-1 ring-black/10" style={{ backgroundColor: promotion.color }} />
                  {promotion.label}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-mt-muted">
            <span className="inline-flex items-center gap-1 font-semibold text-mt-ink">
              <Calendar className="size-3.5 text-mt-blue" aria-hidden="true" />
              {plural(program.activeDepartures, "salida activa", "salidas activas")}
            </span>
            {program.minPrice !== null && <span>Desde <strong className="text-mt-ink">{formatUsd(program.minPrice)}</strong></span>}
          </p>

          <div className="mt-3">
            <p className="mb-1 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1 font-semibold text-mt-secondary">
                {complete ? <CheckCircle2 className="size-3.5 text-emerald-700" aria-hidden="true" />
                  : <Clock className="size-3.5 text-mt-orange-ink" aria-hidden="true" />}
                {completeness.ready}/9 secciones completas{partial > 0 && ` · ${plural(partial, "parcial", "parciales")}`}
              </span>
              <span className="font-bold text-mt-blue tabular-nums">{completeness.percentage}%</span>
            </p>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${complete ? "bg-emerald-500" : "bg-mt-orange"}`} style={{ width: `${completeness.percentage}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-mt-border pt-3">
          <Link href={href} aria-label={`${canWrite ? "Editar" : "Ver"} ficha de ${title}`} className={`${buttonPrimary} px-3`}>
            {canWrite ? <PencilLine className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
            {canWrite ? "Editar ficha" : "Ver ficha"}
          </Link>
          {canWrite && (
            <div className="flex flex-wrap items-center gap-1">
              <NewProgram cloneId={id} programTitle={title} />
              {canDelete && <DeleteProgram program={program} nextId={nextId} />}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
