import { Suspense } from "react";
import { verifySession } from "../../lib/auth/dal";
import type { Role } from "../../lib/auth/session";
import { indicators, listDepartures, listPromotions, TABS, type BoardFilters } from "../../lib/content/board";
import { can } from "../../lib/content/permissions";
import { todayIn } from "../../lib/content/time";
import { QuickAdd } from "./_inicio/alta";
import { BoardControls, BoardRetry } from "./_inicio/controles";
import { CsvDialog } from "./_inicio/csv-dialog";
import { DepartureList } from "./_inicio/salidas";
import { PageHeader } from "./_ui/page-header";
import { buttonSecondary } from "./_ui/styles";
import { logout } from "./login/actions";

export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;
const HEADER = {
  title: "Salidas y cupos", id: "titulo-salidas", eyebrow: "Panel Operativo · Bloqueos Aéreos",
  description: "Haz clic directo en precio, cupos, promoción o estado para editar en línea como en Excel.",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { role } = await verifySession();
  const readOnly = !can("departures.write", role) && !can("operations.movements", role);

  return (
    <main className="grid gap-5 p-4 pb-28 font-sans text-mt-ink md:p-6 md:pb-28">
      <Suspense fallback={<>
        <PageHeader {...HEADER} readOnly={readOnly} />
        <div role="status" className="grid gap-4">
          <span className="sr-only">Cargando</span>
          <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="min-h-32 animate-pulse rounded-2xl border border-mt-border bg-white" />)}
          </div>
          <div aria-hidden="true" className="grid gap-2 rounded-2xl border border-mt-border bg-white p-4">
            {Array.from({ length: 5 }, (_, index) => <div key={index} className="min-h-11 animate-pulse rounded-lg bg-mt-canvas" />)}
          </div>
        </div>
      </>}>
        <Board searchParams={searchParams} role={role} readOnly={readOnly} />
      </Suspense>
      <form action={logout} className="in-[#contenido-admin]:hidden">
        <button type="submit" className={buttonSecondary}>Cerrar sesión</button>
      </form>
    </main>
  );
}

async function Board({ searchParams, role, readOnly }: { searchParams: Promise<SearchParams>; role: Role; readOnly: boolean }) {
  const params = await searchParams;
  const filters: BoardFilters = { tab: TABS.find((tab) => tab === params.tab) ?? "publicadas" };
  for (const name of ["destinationId", "promotionId", "month", "q"] as const) {
    const value = params[name];
    if (typeof value === "string" && value.trim()) filters[name] = value.trim();
  }
  const grouped = params.group === "1";
  const allRows = listDepartures({ tab: "todas" });
  const data = await Promise.all([
    indicators(), allRows, listPromotions(),
    grouped ? listDepartures({ ...filters, group: true })
      : filters.tab === "todas" && Object.keys(filters).length === 1 ? allRows : listDepartures(filters),
  ]).catch(() => null);
  if (!data) return <><PageHeader {...HEADER} readOnly={readOnly} /><BoardRetry /></>;

  const [counts, rows, catalog, results] = data;
  const access = {
    edit: can("departures.write", role), quota: can("operations.movements", role),
    promote: can("promotions.assign", role), remove: role === "administrador",
  };
  const destinations = new Map<string, string>();
  const programs = new Map<number, string>();
  const months = new Set<string>();
  for (const { program, date } of rows) {
    if (program.destination) destinations.set(program.destination.id, program.destination.name);
    programs.set(program.mtpeCode, program.title);
    months.add(date.slice(0, 7));
  }
  const promotions = catalog.map(({ id, label }): [string, string] => [id, label]);
  const shown = results.flatMap((result) => "rows" in result ? result.rows : [result]);
  const filterLabel = [
    filters.tab === "proximas" ? "Próximas a retirarse" : filters.tab[0].toUpperCase() + filters.tab.slice(1),
    destinations.get(filters.destinationId ?? ""), catalog.find((promo) => promo.id === filters.promotionId)?.label,
    filters.month, filters.q,
  ].filter(Boolean).join(" · ");

  return <>
    <PageHeader {...HEADER} readOnly={readOnly} actions={<>
      <CsvDialog rows={shown} view={filters.tab} filterLabel={filterLabel} canWrite={access.edit} />
      {access.edit && <QuickAdd programs={[...programs].map(([mtpeCode, title]) => ({ mtpeCode, title }))}
        promotions={access.promote ? promotions : []} canPublish={can("departures.state", role)} />}
    </>} />
    <BoardControls filters={filters} grouped={grouped} counts={counts} promotions={promotions} months={[...months].sort()}
      destinations={[...destinations].sort(([, a], [, b]) => a.localeCompare(b, "es-PE"))}>
      <DepartureList key={JSON.stringify(filters) + grouped} results={results} can={access} promotions={promotions}
        today={todayIn("America/Lima")} />
    </BoardControls>
  </>;
}
