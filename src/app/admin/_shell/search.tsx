"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatMtpe } from "../../../lib/content/mtpe";
import { searchProgramsAction } from "../programas/actions";

type Results = Awaited<ReturnType<typeof searchProgramsAction>>;

export function SearchResults({ rows, close }: { rows: Results; close: () => void }) {
  return (
    <ul>
      {rows.map(({ id, mtpeCode, title, zone, cities }) => (
        <li key={id}>
          <Link href={`/admin/programas/${id}`} onNavigate={close}
            className="block min-h-11 min-w-11 break-words p-2 hover:underline focus-visible:outline-2 focus-visible:outline-cms-focus">
            {formatMtpe(mtpeCode)} · {title}
            <span className="block text-sm text-cms-muted">{[zone, ...cities].filter(Boolean).join(" · ")}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ProgramSearch() {
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ query: string; rows: Results | "error" } | null>(null);
  const rows = result?.query === query ? result.rows : null;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open || !query.trim()) return;
    let current = true;
    const timer = setTimeout(async () => {
      const rows = await searchProgramsAction(query).catch(() => "error" as const);
      if (current) setResult({ query, rows });
    }, 200);
    return () => { current = false; clearTimeout(timer); };
  }, [open, query, attempt]);

  return (
    <div role="search" aria-label="Búsqueda global" className="relative"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (event.key === "Escape") { field.current?.focus(); setOpen(false); }
      }}>
      <label htmlFor="program-search" className="sr-only">Buscar programas</label>
      <input id="program-search" ref={field} type="search" placeholder="Buscar programas"
        aria-controls={open ? "resultados-programas" : undefined} value={query}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={(event) => { setResult(null); setQuery(event.target.value); setOpen(true); }}
        className="min-h-11 w-full rounded-lg border border-cms-border bg-cms-surface px-2 focus-visible:outline-2 focus-visible:outline-cms-focus" />
      {open && (
        <div id="resultados-programas" className="absolute z-20 max-h-64 w-full overflow-y-auto rounded-lg border border-cms-border bg-cms-surface p-2 text-sm">
          {!query.trim() ? <p>Escribe un código, nombre, destino o ciudad</p>
            : rows === null ? <p role="status">Cargando</p>
            : rows === "error" ? <><p role="status">No se pudo cargar esta sección</p>
              <button type="button" className="min-h-11 min-w-11 underline focus-visible:outline-2 focus-visible:outline-cms-focus"
                onClick={() => { field.current?.focus(); setResult(null); setAttempt(attempt + 1); }}>Reintentar</button></>
            : rows.length ? <SearchResults rows={rows} close={() => { setOpen(false); setQuery(""); setResult(null); }} />
            : <p role="status">No encontramos programas. Prueba otra búsqueda</p>}
        </div>
      )}
    </div>
  );
}
