"use client";

import { Search } from "lucide-react";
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
            className="block min-h-11 min-w-11 break-words rounded-lg px-2.5 py-2 font-semibold text-mt-ink hover:bg-mt-canvas hover:text-mt-blue">
            {formatMtpe(mtpeCode)} · {title}
            <span className="block text-[11.5px] font-normal text-mt-muted">{[zone, ...cities].filter(Boolean).join(" · ")}</span>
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
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#94a3b8]" />
      <input id="program-search" ref={field} type="search" placeholder="Buscar programas"
        aria-controls={open ? "resultados-programas" : undefined} value={query}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={(event) => { setResult(null); setQuery(event.target.value); setOpen(true); }}
        className="min-h-11 w-full rounded-xl border border-mt-border bg-mt-canvas py-2 pr-3 pl-9 text-xs text-mt-ink placeholder:text-mt-muted focus:border-mt-blue focus:bg-white sm:min-h-9" />
      {open && (
        <div id="resultados-programas" className="absolute top-[calc(100%+5px)] right-0 z-40 max-h-[70vh] w-[min(340px,calc(100vw-24px))] overflow-y-auto rounded-[10px] border border-mt-border bg-white p-1.5 text-xs text-mt-secondary shadow-[0_8px_28px_#0a264627] [&>p]:px-2.5 [&>p]:py-2">
          {!query.trim() ? <p>Escribe un código, nombre, destino o ciudad</p>
            : rows === null ? <p role="status">Cargando</p>
            : rows === "error" ? <><p role="status">No se pudo cargar esta sección</p>
              <button type="button" className="min-h-11 min-w-11 px-2.5 font-semibold text-mt-blue underline"
                onClick={() => { field.current?.focus(); setResult(null); setAttempt(attempt + 1); }}>Reintentar</button></>
            : rows.length ? <SearchResults rows={rows} close={() => { setOpen(false); setQuery(""); setResult(null); }} />
            : <p role="status">No encontramos programas. Prueba otra búsqueda</p>}
        </div>
      )}
    </div>
  );
}
