"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DashboardType } from "../../../../lib/operations/stats";
import { field } from "../../_ui/styles";
import { MonthFilter } from "./month-filter";

export function DashboardFilters({ month, months, type }: { month: string; months: string[]; type: DashboardType }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  function change(key: "mes" | "tipo", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
  }

  return (
    <>
      <MonthFilter value={month} months={months} onChange={(value) => change("mes", value)} />
      <label className="grid min-w-44 gap-1 text-xs font-bold text-mt-secondary">
        Tipo de salida
        <select className={`${field} font-normal`} value={type} onChange={(event) => change("tipo", event.target.value)}>
          <option value="todos">Todos</option>
          <option value="bloqueo">Bloqueos</option>
          <option value="tarifa_publicada">Tarifa publicada</option>
        </select>
      </label>
    </>
  );
}
