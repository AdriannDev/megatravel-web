import { Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { field } from "../../../_ui/styles";

// Spec 019 UX2/UX7: prototype `SimpleTable`, `SearchField` and `Empty` (operaciones-next/components/ui.tsx) on the 018 grid,
// shared by Programas, the program detail and Reservas.
export const cell = "px-2.5 py-2 align-middle";
export const cellMeta = "mt-[3px] block text-xs text-mt-muted";
/** UX7: the link keeps a 44 px target inside the row padding (negative margin), so rows stay compact. */
export const rowLink = "-my-2 inline-flex min-h-11 items-center font-[690] text-mt-blue hover:underline";

const headCell = `${cell} sticky top-0 z-10 text-xs font-bold uppercase tracking-[0.05em]`;

/** Scrollable, focusable and named table (UX7) with sticky column headers. */
export function Sheet({ label, headers, children }: { label: string; headers: readonly string[]; children: ReactNode }) {
  const head = headers.map((header) => <th key={header} scope="col" className={headCell}>{header}</th>);
  return (
    <div className="mt-excel-grid-frame max-h-[min(64vh,620px)] overflow-auto border-t border-mt-border" role="region" aria-label={label} tabIndex={0}>
      <table className="mt-excel-grid w-full text-left text-xs text-mt-ink">
        <thead><tr>{head}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function SearchField({ value, onChange, placeholder = "Programa, MTPE o aerolínea" }: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="grid w-60 gap-1 text-xs font-[650] text-mt-secondary">
      Buscar
      <span className="relative block">
        <Search size={17} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-mt-muted" />
        <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={`${field} pl-9`} />
      </span>
    </label>
  );
}

export function Empty({ children = "Sin resultados para estos filtros." }: { children?: ReactNode }) {
  return <p className="border-t border-mt-border px-3 py-[22px] text-center text-sm text-mt-muted">{children}</p>;
}

/** Same failure copy as the CMS lists (018): the read failed, retry by reloading the route. */
export function LoadFailed({ what, href }: { what: string; href: string }) {
  return (
    <p role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
      {`No se pudo cargar ${what}.`}
      <Link href={href} className="inline-flex min-h-11 items-center font-bold underline">Reintentar</Link>
    </p>
  );
}

export function Loading({ children }: { children: string }) {
  return <p role="status" className="min-h-24 rounded-2xl border border-mt-border bg-white p-6 text-sm text-mt-muted">{children}</p>;
}
