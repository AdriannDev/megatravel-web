"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import ProgramSearch from "./search";

const actionControl =
  "inline-flex min-h-11 min-w-11 items-center rounded-lg px-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";

export default function TopBar({ canCreate }: { canCreate: boolean }) {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const actionsOpen = openForPath === pathname;
  const actionsToggle = useRef<HTMLButtonElement>(null);

  return (
    <header className="flex min-w-0 flex-wrap items-start gap-2 border-b border-cms-border bg-cms-surface p-4 xl:col-start-2 xl:row-start-1">
      <div id="busqueda-global" className="min-w-0 flex-1"><ProgramSearch /></div>
      <button
        type="button"
        className={`${actionControl} xl:hidden`}
        ref={actionsToggle}
        aria-expanded={actionsOpen}
        aria-controls="acciones-admin"
        onClick={() => setOpenForPath(actionsOpen ? null : pathname)}
      >
        Acciones
      </button>
      <div
        id="acciones-admin"
        className={`${actionsOpen ? "flex" : "hidden xl:flex"} w-full flex-wrap items-start gap-2 xl:w-auto`}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !actionsOpen) return;
          setOpenForPath(null);
          actionsToggle.current?.focus();
        }}
      >
        {canCreate && (
          <>
            <Link
              href="/admin/programas?nuevo"
              className={`${actionControl} bg-cms-primary text-cms-on-primary hover:underline`}
              onNavigate={() => setOpenForPath(null)}
            >
              Nuevo programa
            </Link>
            <div>
              <button
                type="button"
                className={`${actionControl} text-cms-muted`}
                disabled
                aria-describedby="ayuda-importar-word"
              >
                Importar Word
              </button>
              <p id="ayuda-importar-word" className="px-2 text-sm text-cms-muted">
                Disponible con la importación de Word
              </p>
            </div>
          </>
        )}
        <a
          href="https://bloqueosmegatravel.pe/"
          target="_blank"
          rel="noopener"
          className={`${actionControl} hover:underline`}
        >
          Ver catálogo público<span className="sr-only"> (abre en una pestaña nueva)</span>
        </a>
      </div>
    </header>
  );
}
