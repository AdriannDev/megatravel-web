import Link from "next/link";
import { Suspense } from "react";
import { verifySession } from "../../../lib/auth/dal";
import { listPrograms, searchPrograms } from "../../../lib/content/editor";
import { formatMtpe } from "../../../lib/content/mtpe";
import { can } from "../../../lib/content/permissions";
import DeleteProgram from "./_programas/delete";
import NewProgram from "./_programas/new";
const base = "/admin/programas";
const states = { borrador: "Borrador", publicado: "Publicado", retirado: "Retirado" };
const price = new Intl.NumberFormat("es-PE", { style: "currency", currency: "USD", currencyDisplay: "code" });
const control = "inline-flex min-h-11 min-w-11 items-center rounded-lg px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";

type Props = { searchParams: Promise<{ q?: string | string[]; nuevo?: unknown }> };
export default function ProgramsPage(props: Props) {
  return <Suspense fallback={<p role="status" className="p-4">Cargando</p>}><ProgramsView {...props} /></Suspense>;
}

async function ProgramsView({ searchParams }: Props) {
  const { role } = await verifySession();
  const canWrite = can("programs.write", role);
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const filter = new URLSearchParams(query ? { q: query } : {}).toString();
  const returnHref = filter ? `${base}?${filter}` : base;

  return (
    <main className="grid gap-4 p-4">
      <header className="flex flex-wrap items-center gap-4">
        <h1 id="titulo-programas" tabIndex={-1} className="text-xl font-semibold">Programas</h1>
        {!canWrite ? <span className="text-sm text-cms-muted">Solo lectura</span> : (
          <Link id="nuevo-programa" href={`${base}?${filter ? `${filter}&` : ""}nuevo`} scroll={false}
            className={`${control} bg-cms-primary text-cms-on-primary hover:underline`}>Nuevo programa</Link>
        )}
      </header>
      <form action={base} role="search" aria-label="Listado de programas" className="flex flex-wrap items-end gap-2">
        <div className="grid min-w-0 gap-2">
          <label htmlFor="filtro-programas">Buscar en el listado</label>
          <input id="filtro-programas" name="q" type="search" defaultValue={query} key={query}
            className={`${control} w-full border border-cms-border bg-cms-surface`} />
        </div>
        <button className={`${control} border border-cms-border bg-cms-surface`}>Buscar</button>
        {query && <Link href={base} className={`${control} underline`}>Limpiar búsqueda</Link>}
      </form>
      <Suspense fallback={<p role="status" className="min-h-24 rounded-lg bg-cms-surface p-4">Cargando</p>}>
        <ProgramList query={query} canWrite={canWrite} canDelete={role === "administrador"} returnHref={returnHref} />
      </Suspense>
      {canWrite && "nuevo" in params && <NewProgram returnHref={returnHref} />}
    </main>
  );
}

async function ProgramList({ query, canWrite, canDelete, returnHref }: { query: string; canWrite: boolean; canDelete: boolean; returnHref: string }) {
  const data = await Promise.all([listPrograms(), query ? searchPrograms(query) : null]).catch(() => null);
  if (!data) return <div role="status">No se pudo cargar esta sección <a href={returnHref} className={`${control} underline`}>Reintentar</a></div>;
  const [programs, matches] = data;
  const ids = matches && new Set(matches.map(({ id }) => id));
  const rows = ids ? programs.filter(({ id }) => ids.has(id)) : programs;
  if (!rows.length) return <p role="status">{query ? "No encontramos programas. Prueba otra búsqueda" : "No hay programas"}</p>;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {rows.map((row, index) => (
        <li key={row.id} className="grid min-w-0 gap-2 break-words rounded-lg border border-cms-border bg-cms-surface p-4">
          <p className="font-semibold">{formatMtpe(row.mtpeCode)}</p>
          <h2><Link id={`programa-${row.id}`} href={`${base}/${row.id}`} className={`${control} px-0 font-semibold hover:underline`}>{row.title}</Link></h2>
          <p>Destino: {row.zone ?? "—"} · {states[row.state]}</p>
          <p>{row.completeness.ready}/9 bloques listos</p>
          <p>Salidas activas: {row.activeDepartures} · {row.minPrice === null ? "Sin precio" : `Precio mínimo: ${price.format(row.minPrice)}`}</p>
          {canWrite && <div className="flex flex-wrap items-center gap-2">
            <Link href={`${base}/${row.id}`} aria-label={`Editar ficha de ${row.title}`} className={`${control} underline`}>Editar ficha</Link>
            {canDelete && <DeleteProgram program={row} nextId={(rows[index + 1] ?? rows[index - 1])?.id} />}
          </div>}
        </li>
      ))}
    </ul>
  );
}
