import { Suspense } from "react";
import { verifySession } from "../../../lib/auth/dal";
import { automationLog, listDepartures } from "../../../lib/content/board";
import { formatMtpe } from "../../../lib/content/mtpe";
import { can } from "../../../lib/content/permissions";
import { hoursSince } from "../../../lib/content/time";

export const instant = false;

const route = "/admin/automatizaciones";
const recentDays = 30;
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const timestamp = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });
const panel = "grid min-w-0 gap-4 rounded-lg border border-cms-border bg-cms-surface p-4";
const control = "min-h-11 min-w-11 rounded-lg border border-cms-border px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";
const headings = ["Historial de cupos", "Retiradas automáticas recientes"];
const quotaSources = { drive: "Drive", manual: "Manual", operaciones: "Operaciones" };

export default async function AutomationsPage({ searchParams }: { searchParams: Promise<{ salida?: string | string[] }> }) {
  const { role } = await verifySession();
  const { salida } = await searchParams;
  return <main className="grid min-w-0 gap-4 p-4">
    <header className="flex flex-wrap items-center gap-2">
      <h1 tabIndex={-1} className="text-xl font-semibold">Automatizaciones</h1>
      {!can("operations.write", role) && <span className="text-sm text-cms-muted">Solo lectura</span>}
    </header>
    <Suspense key={typeof salida === "string" ? salida : ""} fallback={headings.map((heading) =>
      <section key={heading} className={panel}>
        <h2 className="text-xl font-semibold">{heading}</h2>
        <div role="status"><span className="sr-only">Cargando</span>
          <div aria-hidden="true" className="min-h-24 rounded-lg bg-cms-page" />
        </div>
      </section>)}>
      <AutomationHistory selection={typeof salida === "string" ? salida : ""} />
    </Suspense>
  </main>;
}

async function AutomationHistory({ selection }: { selection: string }) {
  const [departures, log] = await Promise.all([
    listDepartures({ tab: "todas" }).catch(() => null),
    automationLog({ days: Math.ceil(hoursSince(new Date(0)) / 24) }).catch(() => null),
  ]);
  const selected = departures?.find((item) => item.id === selection);
  const quotas = selected && log?.quotas.filter((change) => change.departureId === selection);
  const retirements = log?.retirements.filter((change) => hoursSince(change.changedAt) <= recentDays * 24);
  const retry = <p role="status">No se pudo cargar esta sección{" "}
    <a className={`${control} inline-flex items-center underline`} href={selection ? `${route}?salida=${encodeURIComponent(selection)}` : route}>Reintentar</a>
  </p>;

  return <>
    <section className={panel} aria-labelledby="historial-cupos">
      <h2 className="text-xl font-semibold" id="historial-cupos">{headings[0]}</h2>
      {departures ? <>
        <form action={route} method="get" className="grid min-w-0 items-end gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
          <label className="grid min-w-0 gap-2">Salida por MTPE y fecha
            <select name="salida" defaultValue={selected?.id ?? ""} className={`${control} w-full min-w-0 bg-cms-surface`}>
              <option value="">Seleccionar salida</option>
              {departures.map(({ id, date: departureDate, program }) => <option key={id} value={id}>
                {formatMtpe(program.mtpeCode)} · {date.format(new Date(departureDate))}
              </option>)}
            </select>
          </label>
          <button className={control} disabled={!departures.length}>Ver historial</button>
        </form>
        {!selected ? <p>Elige una salida para ver su historial</p> : !quotas ? retry : !quotas.length ?
          <p>Esta salida aún no tiene cambios de cupo</p> :
          <ol className="grid gap-2">{quotas.map((change) => <li key={change.id} className="grid gap-2 rounded-lg border border-cms-border p-4 wrap-anywhere">
            <time className="font-semibold" dateTime={change.changedAt.toISOString()}>{timestamp.format(change.changedAt)}</time>
            <dl className="grid gap-2 md:grid-cols-2">
              <div><dt>Origen</dt><dd>{quotaSources[change.source]}</dd></div>
              <div><dt>Autor o proceso</dt><dd>{change.actor}</dd></div>
              <div><dt>Cupo anterior</dt><dd>{change.oldQuota ?? "Sin informar"}</dd></div>
              <div><dt>Cupo nuevo</dt><dd>{change.newQuota ?? "Sin informar"}</dd></div>
            </dl>
          </li>)}</ol>}
      </> : retry}
    </section>
    <section className={panel} aria-labelledby="retiradas-automaticas">
      <h2 className="text-xl font-semibold" id="retiradas-automaticas">{headings[1]}</h2>
      {retirements ? <>
        <p className="text-sm text-cms-muted">Últimos {recentDays} días</p>
        {retirements.length ? <ol className="grid gap-2">{retirements.map((change) => <li key={change.id}
          className="grid gap-2 rounded-lg border border-cms-border p-4 wrap-anywhere md:grid-cols-3">
          <time dateTime={change.changedAt.toISOString()}>{timestamp.format(change.changedAt)}</time>
          <span>{change.mtpeCode === null ? "MTPE no disponible" : formatMtpe(change.mtpeCode)}</span>
          {change.date ? <time dateTime={change.date}>Salida del {date.format(new Date(change.date))}</time> :
            <span>{change.entity === "program" ? "Programa" : "Salida eliminada"}</span>}
        </li>)}</ol> : <p>No hay retiradas automáticas recientes</p>}
      </> : retry}
    </section>
  </>;
}
