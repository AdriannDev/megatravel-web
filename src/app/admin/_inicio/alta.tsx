"use client";

/**
 * QuickAdd — «Añadir salida rápida» (spec 018 §2, B2, D3, R6): one or more dates for a program, each with its own
 * price, previous price, quota, promotion, price condition, priority and retirement lead days. All or nothing.
 * Used by Salidas y cupos (`/admin`) and by section 2 of the program editor.
 *
 * Props:
 * - `program?` ({ mtpeCode }): fixed program (editor). Without it the dialog asks for the MTPE code.
 * - `programs?` ({ mtpeCode, title }[]): suggestions for the MTPE field.
 * - `promotions?` ([id, label][]): shows the per-date promotion column (only for roles with `promotions.assign`).
 * - `canPublish?` (boolean): shows «Publicar N salida(s)» (`departures.state`); «Guardar borrador» is always there.
 *
 * DuplicateDeparture — icon button that copies a departure as a draft 14 days later (prototype «Duplicar +14 d»).
 */
import { Copy, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { BoardRow } from "../../../lib/content/board";
import { formatShortDate } from "../../../lib/content/format";
import { formatMtpe, parseMtpe } from "../../../lib/content/mtpe";
import { retirementDate } from "../../../lib/content/rules";
import { addDays } from "../../../lib/content/time";
import { AdminDialog } from "../_ui/dialog";
import { buttonOrange, buttonPrimary, buttonSecondary, field } from "../_ui/styles";
import { createDeparturesAction } from "../salidas/actions";
import { MESSAGES, parseCell, report } from "./edicion";

type Draft = {
  date: string; priceDouble: string; pricePrevious: string; quota: string; promotionId: string;
  priceCondition: string; priority: string; retirementLeadDays: string;
};
const EMPTY: Draft = {
  date: "", priceDouble: "", pricePrevious: "", quota: "", promotionId: "",
  priceCondition: "Por persona en habitación doble", priority: "", retirementLeadDays: "30",
};
const NUMBERS = [
  ["priceDouble", "Precio USD"], ["pricePrevious", "Anterior (opc.)"], ["quota", "Cupos"],
] as const;
const EXTRA = [["priority", "Prioridad (opc.)"], ["retirementLeadDays", "Días ret."]] as const;
const labelClass = "grid min-w-0 gap-1 text-xs font-bold text-mt-secondary";

export function QuickAdd({ program, programs = [], promotions = [], canPublish = true }: {
  program?: { mtpeCode: number }; programs?: { mtpeCode: number; title: string }[];
  promotions?: [string, string][]; canPublish?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={buttonOrange} onClick={() => setOpen(true)}>
      <Plus className="size-4" aria-hidden="true" />
      Añadir salida rápida
    </button>
    {open && <QuickAddDialog program={program} programs={programs} promotions={promotions} canPublish={canPublish} close={() => setOpen(false)} />}
  </>;
}

function QuickAddDialog({ program, programs, promotions, canPublish, close }: {
  program?: { mtpeCode: number }; programs: { mtpeCode: number; title: string }[];
  promotions: [string, string][]; canPublish: boolean; close: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const [mtpe, setMtpe] = useState(program ? formatMtpe(program.mtpeCode) : "");
  const [rows, setRows] = useState<Draft[]>([EMPTY]);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const known = programs.find(({ mtpeCode }) => mtpeCode === parseMtpe(mtpe));

  function edit(index: number, name: keyof Draft, value: string) {
    setRows(rows.map((row, at) => at === index ? { ...row, [name]: value } : row));
    setProblem("");
  }

  async function save(publish: boolean) {
    if (busy) return;
    const code = parseMtpe(mtpe);
    if (code === null) return setProblem("Introduce un código MTPE válido, por ejemplo MTPE-10038");
    const dates = [];
    for (const [index, row] of rows.entries()) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date)) return setProblem(`Fecha ${index + 1}: elige la fecha de salida`);
      const values: Record<string, unknown> = { date: row.date };
      for (const name of ["priceDouble", "pricePrevious", "quota", "priceCondition", "priority", "retirementLeadDays"] as const) {
        const parsed = parseCell(name, row[name]);
        if ("problem" in parsed) return setProblem(`Fecha ${index + 1}: ${parsed.problem}`);
        values[name] = parsed.value;
      }
      if (row.promotionId) values.promotionId = row.promotionId;
      dates.push(values);
    }
    setBusy(true);
    try {
      const result = await createDeparturesAction(code, dates, { quotaVisible: true }, publish);
      if ("error" in result) return setProblem(result.error === "validation"
        ? "Revisa los datos: el código MTPE debe existir y cada fecha necesita precio y cupos válidos" : MESSAGES[result.error]);
      report(result, () => router.refresh(), `${dates.length} ${dates.length === 1 ? "salida" : "salidas"} ${publish ? "publicadas" : "guardadas en borrador"}`);
      close();
    } catch {
      setProblem(MESSAGES.connection);
    } finally {
      setBusy(false);
    }
  }

  return <AdminDialog size="xl" title="Añadir salidas rápidas" busy={busy} onClose={close}
    description="Agrega una o varias fechas a un programa existente (MTPE), cada una con sus valores."
    footer={<>
      <button type="button" className={buttonSecondary} disabled={busy} onClick={close}>Cancelar</button>
      <button type="button" className={`${buttonSecondary} text-mt-blue`} disabled={busy} onClick={() => save(false)}>Guardar borrador</button>
      {canPublish && <button type="button" className={buttonPrimary} disabled={busy} onClick={() => save(true)}>
        {busy ? "Guardando…" : `Publicar ${rows.length} salida(s)`}
      </button>}
    </>}>
    <div className="grid gap-4">
      {program ? <p className="text-sm text-mt-secondary">Programa <strong className="font-mono text-mt-blue">{mtpe}</strong></p> : (
        <label className={labelClass}>
          Programa (MTPE)
          <input data-initial-focus className={field} list={`${id}-programs`} placeholder="MTPE-10038" value={mtpe}
            aria-describedby={`${id}-program`} onChange={(event) => { setMtpe(event.currentTarget.value); setProblem(""); }} />
          <datalist id={`${id}-programs`}>
            {programs.map(({ mtpeCode, title }) => <option key={mtpeCode} value={formatMtpe(mtpeCode)}>{title}</option>)}
          </datalist>
          <span id={`${id}-program`} className="font-normal text-mt-muted">{known ? known.title : "Escribe o elige el código del programa"}</span>
        </label>
      )}
      <ol className="grid gap-2.5">
        {rows.map((row, index) => {
          const days = Number(row.retirementLeadDays);
          const retire = row.date && /^\d+$/.test(row.retirementLeadDays) && days <= 365 ? retirementDate({ date: row.date, retirementLeadDays: days }) : null;
          return <li key={index} className="grid gap-2 rounded-xl border border-mt-border bg-mt-canvas p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-mt-ink">Fecha {index + 1}{retire && <span className="font-semibold text-mt-secondary"> · Retiro {formatShortDate(retire)}</span>}</span>
              {rows.length > 1 && <button type="button" aria-label={`Quitar fecha ${index + 1}`} onClick={() => setRows(rows.filter((_, at) => at !== index))}
                className="grid min-h-11 min-w-11 place-items-center rounded-lg text-rose-700 hover:bg-rose-50">
                <X className="size-4" aria-hidden="true" />
              </button>}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <label className={labelClass}>Fecha salida
                <input type="date" className={field} value={row.date} onChange={(event) => edit(index, "date", event.currentTarget.value)} />
              </label>
              {NUMBERS.map(([name, label]) => <label key={name} className={labelClass}>{label}
                <input className={field} inputMode={name === "quota" ? "numeric" : "decimal"} value={row[name]}
                  onChange={(event) => edit(index, name, event.currentTarget.value)} />
              </label>)}
              {promotions.length > 0 && <label className={labelClass}>Promoción
                <select className={field} value={row.promotionId} onChange={(event) => edit(index, "promotionId", event.currentTarget.value)}>
                  <option value="">Sin promo</option>
                  {promotions.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                </select>
              </label>}
              <label className={`${labelClass} col-span-2 ${promotions.length ? "sm:col-span-1" : "sm:col-span-2"}`}>Condición
                <input className={field} value={row.priceCondition} onChange={(event) => edit(index, "priceCondition", event.currentTarget.value)} />
              </label>
              {EXTRA.map(([name, label]) => <label key={name} className={labelClass}>{label}
                <input className={field} inputMode="numeric" value={row[name]} onChange={(event) => edit(index, name, event.currentTarget.value)} />
              </label>)}
            </div>
          </li>;
        })}
      </ol>
      <button type="button" className="inline-flex min-h-11 items-center gap-1 justify-self-start text-xs font-bold text-mt-blue hover:underline"
        onClick={() => setRows([...rows, { ...rows[rows.length - 1], date: "" }])}>
        <Plus className="size-3.5" aria-hidden="true" />
        Añadir otra fecha
      </button>
      {problem && <p role="alert" className="text-sm font-semibold text-rose-700">{problem}</p>}
    </div>
  </AdminDialog>;
}

export function DuplicateDeparture({ row, name }: { row: BoardRow; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const date = addDays(row.date, 14);
  const { program, priceDouble, pricePrevious, initialQuota, quotaVisible, lastSeatsSource, retirementLeadDays, priceCondition, priority } = row;
  return <button type="button" aria-label={`Duplicar ${name} (+14 días)`} disabled={busy}
    className="grid min-h-11 min-w-11 place-items-center rounded-lg text-mt-muted transition-colors hover:bg-mt-blue-soft hover:text-mt-blue disabled:opacity-50"
    onClick={async () => {
      setBusy(true);
      try {
        report(await createDeparturesAction(program.mtpeCode, [date], { priceDouble, pricePrevious, quota: initialQuota, quotaVisible,
          lastSeats: lastSeatsSource === "forced", retirementLeadDays, priceCondition, priority }, false),
        () => router.refresh(), `Borrador creado para el ${formatShortDate(date)}`);
      } catch {
        report({ error: "connection" }, () => router.refresh(), "");
      } finally {
        setBusy(false);
      }
    }}>
    <Copy className="size-4" aria-hidden="true" />
  </button>;
}
