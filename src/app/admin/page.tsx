import { Suspense } from "react";
import { verifySession } from "../../lib/auth/dal";
import { indicators, listDepartures, listPromotions, TABS, type BoardFilters } from "../../lib/content/board";
import { can } from "../../lib/content/permissions";
import { QuickAdd } from "./_inicio/alta";
import { BoardControls, BoardRetry } from "./_inicio/controles";
import { DepartureList } from "./_inicio/salidas";
import { logout } from "./login/actions";

export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { role } = await verifySession();
  const canEdit = can("departures.write", role);

  return (
    <main className="grid gap-4 bg-cms-page p-4 font-sans text-cms-ink">
      <header className="flex flex-wrap items-center gap-2">
        <h1 tabIndex={-1} className="text-xl font-semibold">Inicio</h1>
        {!canEdit && <span className="text-sm text-cms-muted">Solo lectura</span>}
      </header>
      <Suspense fallback={
        <div role="status" className="grid gap-4">
          <span className="sr-only">Cargando</span>
          <div aria-hidden="true" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="min-h-24 rounded-lg border border-cms-border bg-cms-surface" />
            ))}
          </div>
          <div aria-hidden="true" className="grid gap-2 rounded-lg bg-cms-surface p-4">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="min-h-11 rounded-lg bg-cms-page" />
            ))}
          </div>
        </div>
      }>
        <Board searchParams={searchParams} canEdit={canEdit} canDelete={role === "administrador"} />
      </Suspense>
      <form action={logout} className="in-[#contenido-admin]:hidden">
        <button type="submit" className="min-h-11 rounded-lg border border-cms-border bg-cms-surface px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus">
          Cerrar sesión
        </button>
      </form>
    </main>
  );
}

async function Board({ searchParams, canEdit, canDelete }: { searchParams: Promise<SearchParams>; canEdit: boolean; canDelete: boolean }) {
  const params = await searchParams;
  const filters: BoardFilters = { tab: TABS.find((tab) => tab === params.tab) ?? "publicadas" };
  for (const name of ["zoneId", "promotionId", "month", "q"] as const) {
    const value = params[name];
    if (typeof value === "string" && value.trim()) filters[name] = value.trim();
  }
  const grouped = params.group === "1";
  const allRows = listDepartures({ tab: "todas" });

  const data = await Promise.all([
    indicators(),
    allRows,
    listPromotions(),
    grouped ? listDepartures({ ...filters, group: true })
      : filters.tab === "todas" && Object.keys(filters).length === 1 ? allRows
      : listDepartures(filters),
  ]).catch(() => null);
  if (!data) return <BoardRetry />;

  const [counts, rows, catalog, results] = data;
  const zones = new Map<string, string>();
  const promotions = catalog.map(({ id, label }): [string, string] => [id, label]);
  const months = new Set<string>();
  for (const { program, date } of rows) {
    if (program.zoneId && program.zone) zones.set(program.zoneId, program.zone);
    months.add(date.slice(0, 7));
  }

  return (
    <BoardControls
      filters={filters} grouped={grouped} counts={counts}
      zones={[...zones].sort(([, a], [, b]) => a.localeCompare(b, "es-PE"))}
      promotions={promotions}
      months={[...months].sort()}
    >
      {canEdit && <QuickAdd />}
      <DepartureList key={JSON.stringify(filters)} results={results} currentRows={canEdit ? rows : undefined}
        canEdit={canEdit} canDelete={canDelete} promotions={promotions} />
      {!results.length && (
        <p role="status" className="rounded-lg bg-cms-surface p-4">No hay salidas en esta vista</p>
      )}
    </BoardControls>
  );
}
