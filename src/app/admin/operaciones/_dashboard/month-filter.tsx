"use client";

import { usePathname, useRouter } from "next/navigation";
import { field } from "../../_ui/styles";
import { formatMonth } from "./format";

// «Mes de salida» of the Dashboard and Ventas (prototype `SelectField`); the month lives in `?mes=` so the server filters.
export function MonthFilter({ value, months, onChange }: { value: string; months: string[]; onChange?: (month: string) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <label className="grid min-w-44 gap-1 text-xs font-bold text-mt-secondary">
      Mes de salida
      <select
        className={`${field} font-normal`}
        value={value}
        onChange={(event) => onChange ? onChange(event.target.value) : router.replace(event.target.value ? `${pathname}?mes=${event.target.value}` : pathname, { scroll: false })}
      >
        <option value="">Todos los meses</option>
        {months.map((key) => <option key={key} value={key}>{formatMonth(key)}</option>)}
      </select>
    </label>
  );
}
