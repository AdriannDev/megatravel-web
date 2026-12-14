"use client";

import { Search, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import type { ProgramListItem } from "../../../../lib/content/editor";
import { ImportCsvDialog } from "../../_components/import-csv-dialog";
import { buttonSecondary, segmented, segmentedItem } from "../../_ui/styles";
import { searchProgramsAction } from "../actions";
import { ProgramCard } from "./card";

type Status = "todos" | ProgramListItem["state"];
type Matches = { query: string; ids: Set<string> | "error" };

/**
 * Filter bar and cards (prototype `ProgramsListView.tsx:84-137`). The text filter uses `searchPrograms`
 * (MTPE, title, zones and cities, brechas C13) as the user types; «Retirados» is the 4th option (D4).
 */
export default function ProgramList({ programs, canWrite, canDelete }: {
  programs: ProgramListItem[]; canWrite: boolean; canDelete: boolean;
}) {
  const [query, setQuery] = useState("");
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState<Status>("todos");
  const [search, setSearch] = useState<Matches | null>(null);
  const [attempt, setAttempt] = useState(0);
  const text = query.trim();

  useEffect(() => {
    if (!text) return;
    let current = true;
    const timer = setTimeout(async () => {
      const ids = await searchProgramsAction(text).then((rows) => new Set(rows.map(({ id }) => id)), () => "error" as const);
      if (current) setSearch({ query: text, ids });
    }, 200);
    return () => { current = false; clearTimeout(timer); };
  }, [text, attempt]);

  // While a new search runs, the last answer keeps filtering so the cards do not flash.
  const fresh = search?.query === text;
  const failed = !!text && fresh && search.ids === "error";
  const ids = text && search && search.ids !== "error" ? search.ids : null;
  const rows = programs.filter((row) => (status === "todos" || row.state === status) && (!ids || ids.has(row.id)));
  const filters: [Status, string][] = [
    ["todos", `Todos (${programs.length})`], ["borrador", "Borradores"], ["publicado", "Publicados"], ["retirado", "Retirados"],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mt-border bg-white p-3.5">
        <div role="search" aria-label="Programas" className="relative max-w-sm min-w-0 flex-1 basis-56">
          <label htmlFor="filtro-programas" className="sr-only">Buscar por MTPE, nombre o ciudad</label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mt-muted" />
          <input id="filtro-programas" type="search" value={query} placeholder="Buscar por MTPE, nombre o ciudad..."
            onChange={(event) => setQuery(event.target.value)}
            className="min-h-11 w-full rounded-xl border border-mt-border bg-mt-canvas py-2 pr-3 pl-9 text-xs text-mt-ink placeholder:text-mt-muted focus:border-mt-blue focus:bg-white" />
        </div>
        <div role="group" aria-label="Estado" className={segmented}>
          {filters.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={status === key} className={segmentedItem} onClick={() => setStatus(key)}>{label}</button>
          ))}
        </div>
        {canWrite && <button type="button" className={buttonSecondary} onClick={() => setImporting(true)}>
          <Upload className="size-4" aria-hidden="true" />Importar programas (CSV)
        </button>}
      </div>
      {canWrite && importing && <ImportCsvDialog dataset="programs" onClose={() => {
        setImporting(false);
        if (text) setAttempt((value) => value + 1);
      }} />}

      <p role="status" className="sr-only">{text && !fresh ? "Buscando…" : `${rows.length} programas`}</p>
      {failed ? (
        <p role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
          No se pudo completar la búsqueda.
          <button type="button" className="min-h-11 font-bold underline" onClick={() => { setSearch(null); setAttempt(attempt + 1); }}>Reintentar</button>
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-mt-border bg-white p-6 text-sm text-mt-muted">
          {programs.length ? "No hay programas que coincidan con la búsqueda y el estado elegido." : "Todavía no hay programas."}
        </p>
      ) : (
        <ul aria-label="Programas" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {rows.map((row, index) => (
            <li key={row.id} className="min-w-0">
              <ProgramCard program={row} canWrite={canWrite} canDelete={canDelete} nextId={(rows[index + 1] ?? rows[index - 1])?.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
