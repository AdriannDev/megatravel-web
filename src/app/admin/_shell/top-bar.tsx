import { Plus } from "lucide-react";
import Link from "next/link";
import ProgramSearch from "./search";

// Spec 014 D1: the top bar keeps the global search and «Nuevo programa» until spec 018 moves them.
export default function TopBar({ canCreate }: { canCreate: boolean }) {
  return (
    <>
      <div id="busqueda-global" className="min-w-0 flex-1 sm:w-48 sm:flex-none lg:w-64"><ProgramSearch /></div>
      {canCreate && (
        <Link
          href="/admin/programas?nuevo"
          className="inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-mt-blue text-xs font-bold text-white shadow-xs transition hover:bg-mt-blue-dark lg:size-auto lg:px-4 lg:py-2"
        >
          <Plus aria-hidden="true" className="size-4" />
          <span className="max-lg:sr-only">Nuevo programa</span>
        </Link>
      )}
    </>
  );
}
