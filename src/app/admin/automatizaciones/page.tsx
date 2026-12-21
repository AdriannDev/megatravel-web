import { Suspense } from "react";
import { verifySession } from "../../../lib/auth/dal";
import { automationLog, listDepartures } from "../../../lib/content/board";
import { formatMtpe } from "../../../lib/content/mtpe";
import { can } from "../../../lib/content/permissions";
import { hoursSince } from "../../../lib/content/time";
import { logServerError } from "../../../lib/log-server-error";
import { PageHeader } from "../_ui/page-header";
import { buttonPrimary, field } from "../_ui/styles";

export const instant = false;

const route = "/admin/automatizaciones";
const recentDays = 30;
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const timestamp = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });
const panel = "grid min-w-0 gap-4 rounded-2xl border border-mt-border bg-white p-4 sm:p-5";
const heading = "text-sm font-bold text-mt-ink";
const entry = "grid gap-2 rounded-xl border border-mt-border bg-mt-canvas p-3 text-sm text-mt-ink wrap-anywhere";
const retryLink = "inline-flex min-h-11 items-center font-bold text-mt-blue underline";
const headings = ["Historial de cupos", "Retiradas automáticas recientes"];
const quotaSources = { drive: "Drive", manual: "Manual", operaciones: "Operaciones" };

export default async function AutomationsPage({ searchParams }: { searchParams: Promise<{ salida?: string | string[] }> }) {
  const { role } = await verifySession();
  const { salida } = await searchParams;
  return <main className="grid min-w-0 gap-5 p-4 pb-12 sm:p-6">
    <PageHeader eyebrow="Procesos automáticos" title="Automatizaciones" id="titulo-automatizaciones" readOnly={!can("operations.write", role)}
      description="Historial de cupos sincronizados y salidas retiradas automáticamente al pasar su fecha de retiro." />
    <Suspense key={typeof salida === "string" ? salida : ""} fallback={headings.map((title) =>
      <section key={title} className={panel}>
        <h2 className={heading}>{title}</h2>
        <div role="status"><span className="sr-only">Cargando</span>
          <div aria-hidden="true" className="min-h-24 animate-pulse rounded-xl bg-mt-canvas" />
        </div>
      </section>)}>
      <AutomationHistory selection={typeof salida === "string" ? salida : ""} />
    </Suspense>
  </main>;
}

async function AutomationHistory({ selection }: { selection: string }) {
  const [departures, log] = await Promise.all([
    listDepartures({ tab: "todas" }).catch((error) => logServerError("listDepartures", error, null)),
    automationLog({ days: Math.ceil(hoursSince(new Date(0)) / 24) }).catch((error) => logServerError("automationLog", error, null)),
  ]);
  const selected = departures?.find((item) => item.id === selection);
  const quotas = selected && log?.quotas.filter((change) => change.departureId === selection);
  const retirements = log?.retirements.filter((change) => hoursSince(change.changedAt) <= recentDays * 24);
  const retry = <p role="status" className="text-sm text-mt-secondary">No se pudo cargar esta sección{" "}
    <a className={retryLink} href={selection ? `${route}?salida=${encodeURIComponent(selection)}` : route}>Reintentar</a>
  </p>;

  return <>
    <section className={panel} aria-labelledby="historial-cupos">
      <h2 className={heading} id="historial-cupos">{headings[0]}</h2>
      {departures ? <>
        <form action={route} method="get" className="grid min-w-0 items-end gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
          <label className="grid min-w-0 gap-1 text-xs font-bold text-mt-secondary">Salida por MTPE y fecha
            <select name="salida" defaultValue={selected?.id ?? ""} className={`${field} min-w-0`}>
              <option value="">Seleccionar salida</option>
              {departures.map(({ id, date: departureDate, program }) => <option key={id} value={id}>
                {formatMtpe(program.mtpeCode)} · {date.format(new Date(departureDate))}
              </option>)}
            </select>
          </label>
          <button className={buttonPrimary} disabled={!departures.length}>Ver historial</button>
        </form>
        {!selected ? <p className="text-sm text-mt-muted">Elige una salida para ver su historial</p> : !quotas ? retry : !quotas.length ?
          <p className="text-sm text-mt-muted">Esta salida aún no tiene cambios de cupo</p> :
          <ol className="grid gap-2">{quotas.map((change) => <li key={change.id} className={entry}>
            <time className="font-semibold" dateTime={change.changedAt.toISOString()}>{timestamp.format(change.changedAt)}</time>
            <dl className="grid gap-2 md:grid-cols-2 [&_dt]:text-xs [&_dt]:font-bold [&_dt]:text-mt-secondary">
              <div><dt>Origen</dt><dd>{quotaSources[change.source]}</dd></div>
              <div><dt>Autor o proceso</dt><dd>{change.actor}</dd></div>
              <div><dt>Cupo anterior</dt><dd>{change.oldQuota ?? "Sin informar"}</dd></div>
              <div><dt>Cupo nuevo</dt><dd>{change.newQuota ?? "Sin informar"}</dd></div>
            </dl>
          </li>)}</ol>}
      </> : retry}
    </section>
    <section className={panel} aria-labelledby="retiradas-automaticas">
      <h2 className={heading} id="retiradas-automaticas">{headings[1]}</h2>
      {retirements ? <>
        <p className="text-xs text-mt-muted">Últimos {recentDays} días</p>
        {retirements.length ? <ol className="grid gap-2">{retirements.map((change) => <li key={change.id}
          className={`${entry} md:grid-cols-3`}>
          <time dateTime={change.changedAt.toISOString()}>{timestamp.format(change.changedAt)}</time>
          <span>{change.mtpeCode === null ? "MTPE no disponible" : formatMtpe(change.mtpeCode)}</span>
          {change.date ? <time dateTime={change.date}>Salida del {date.format(new Date(change.date))}</time> :
            <span>{change.entity === "program" ? "Programa" : "Salida eliminada"}</span>}
        </li>)}</ol> : <p className="text-sm text-mt-muted">No hay retiradas automáticas recientes</p>}
      </> : retry}
    </section>
  </>;
}
