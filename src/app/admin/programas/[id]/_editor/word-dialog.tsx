"use client";

import { Check, CircleCheck, CircleMinus, Download, FileText, TriangleAlert, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import { encodeCsv } from "../../../../../lib/imports/csv";
import type { WordBlockId, WordPreview } from "../../../../../lib/imports/word";
import { downloadCsv } from "../../../_inicio/exportar";
import { AdminDialog } from "../../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field, pill } from "../../../_ui/styles";

import { departureTable, generalKeys, wordDetails, wordNotice, type WordComparison, type WordSelection } from "./word-preview";

export type { WordSelection };
export type WordFile = { name: string; preview: WordPreview };
export const wordLabels = {
  general: "Datos generales", itinerary: "Itinerario", includes: "Incluye", excludes: "No incluye", hotels: "Hoteles",
  rates: "Tarifas", supplements: "Suplementos", notes: "Notas de tarifas", departures: "Salidas",
  tours: "Tours opcionales", conditions: "Requisitos y condiciones",
};
const blocks = Object.keys(wordLabels) as WordBlockId[];
const replacements: Partial<Record<WordBlockId, string>> = {
  tours: "Reemplaza los tours propios. Se conservan los vinculados al catálogo.",
  supplements: "Reemplaza los suplementos actuales.",
  notes: "Reemplaza las notas de los tipos detectados.",
  includes: "Reemplaza la lista actual.", excludes: "Reemplaza la lista actual.",
  conditions: "Reemplaza solo las listas detectadas de requisitos y condiciones propias.",
  itinerary: "Reemplaza el itinerario actual.", rates: "Reemplaza las tarifas actuales.", hotels: "Reemplaza los hoteles actuales.",
};
const confidenceStyles = {
  Alta: { icon: CircleCheck, tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  Revisar: { icon: TriangleAlert, tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "No detectado": { icon: CircleMinus, tone: "border-slate-200 bg-slate-100 text-slate-700" },
};

const validQuota = (value = "") => /^\d+$/.test(value) && Number(value) <= 9999;
const allQuotaLabel = "Cupo para todas las salidas";

export default function WordDialog({ current, dirty, initial, onApply, onClose }: {
  current?: WordComparison; dirty?: boolean; initial?: WordFile;
  onApply: (selection: WordSelection, file: WordFile) => Promise<string | undefined>; onClose: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [selected, setSelected] = useState<WordBlockId[]>([]);
  const [quotas, setQuotas] = useState<Record<string, string>>({});
  const [quotaError, setQuotaError] = useState<{ index: number | "all" }>();
  const invalidInput = useRef<HTMLInputElement>(null);
  const quotaErrorId = useId();
  const preview = file?.preview;
  const departures = preview?.blocks.departures?.data ?? [];
  const byDate = current?.departures && Map.groupBy(current.departures, row => row.date);
  const quotasDisabled = !!busy || !selected.includes("departures");
  const code = preview?.blocks.general.data.mtpeCode;
  const existing = current?.general?.mtpeCode;
  const fields = generalKeys.filter((key) =>
    String(current?.general?.[key] ?? "").trim() || String(preview?.blocks.general.data[key] ?? "").trim());
  const mismatch = code !== undefined && existing !== undefined && code !== existing
    ? `El Word corresponde a ${formatMtpe(code)} y estás editando ${formatMtpe(existing)}. Elige el archivo de este programa.` : "";
  const visible = blocks.filter((key) => preview?.blocks[key] && !preview.blocks[key].issues.some(({ code }) => code === "forbidden"));
  const available = visible.filter((key) => {
    const block = preview?.blocks[key];
    if (!block || block.confidence === "No detectado") return false;
    if (Array.isArray(block.data)) return block.data.length > 0;
    return Object.entries(block.data).some(([field, value]) =>
      !["recorrido", "countries", "airlines"].includes(field) && (!current || field !== "mtpeCode") && String(value ?? "").trim());
  });

  useEffect(() => {
    if (!busy && (file || error)) summary.current?.focus();
  }, [busy, file, error]);

  useEffect(() => {
    if (quotaError) invalidInput.current?.focus();
  }, [quotaError]);

  function quotaInput(index: number | "all", label: string) {
    const invalid = quotaError?.index === index;
    return <>
      <input type="number" inputMode="numeric" min={0} max={9999} step={1} required={index !== "all"}
        className={`${field} w-28! scroll-mt-14 tabular-nums aria-invalid:border-rose-700 disabled:bg-mt-canvas`}
        aria-label={label} disabled={quotasDisabled} value={quotas[index] ?? ""}
        ref={invalid ? invalidInput : undefined} aria-invalid={invalid || undefined} aria-describedby={invalid ? quotaErrorId : undefined}
        onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
        onChange={event => {
          setQuotas({ ...quotas, [index]: event.currentTarget.value });
          if (invalid) setQuotaError(undefined);
        }} />
      {invalid && <span id={quotaErrorId} role="alert" className="mt-1 block max-w-36 text-xs font-semibold text-rose-800">
        Escribe un cupo entero de 0 a 9999.
      </span>}
    </>;
  }

  function applyToAll() {
    if (!validQuota(quotas.all)) {
      setQuotaError({ index: "all" });
      return;
    }
    const next = { ...quotas };
    departures.forEach(({ date }, index) => {
      if (!byDate?.has(date)) next[index] = quotas.all;
    });
    setQuotas(next);
    setQuotaError(undefined);
  }

  async function readWordFile(upload: File) {
    setName(upload.name);
    setSelected([]);
    setQuotas({});
    setQuotaError(undefined);
    setError("");
    setFile(undefined);
    if (!/\.docx$/i.test(upload.name) || !upload.size || upload.size > 10 * 1024 * 1024) {
      setError("Elige un archivo .docx con contenido de hasta 10 MB.");
      return;
    }
    setBusy("Analizando el archivo…");
    try {
      const body = new FormData();
      body.set("file", upload);
      const response = await fetch("/api/admin/importaciones/word", { method: "POST", body });
      const result = await response.json();
      if (response.ok && result.data?.blocks) setFile({ name: upload.name, preview: result.data });
      else setError(result.error?.message || "No pudimos leer el archivo.");
    } catch {
      setError("No pudimos analizar el archivo. Vuelve a intentarlo.");
    } finally {
      setBusy("");
    }
  }

  async function applyWord() {
    if (!file || busy || mismatch || !selected.length) return;
    setError("");
    setQuotaError(undefined);
    if (selected.includes("departures")) {
      const index = departures.findIndex(({ date }, i) => !byDate?.has(date) && !validQuota(quotas[i]));
      if (index !== -1) {
        setQuotaError({ index });
        return;
      }
    }
    setBusy("Preparando los cambios…");
    try {
      const selection: WordSelection = Object.fromEntries(selected.map((key) => [key, key === "departures"
        ? departures.map((row, i) => ({ ...row, quota: byDate?.has(row.date) ? 0 : Number(quotas[i]) }))
        : file.preview.blocks[key].data]));
      setError(await onApply(selection, file) ?? "");
    } catch {
      setError("No pudimos aplicar los bloques. Vuelve a intentarlo.");
    } finally {
      setBusy("");
    }
  }

  return <div className="contents [&_header]:bg-mt-blue-dark [&_header>div]:relative [&_header>div]:ps-12 [&_header_h2]:text-white [&_header_p]:text-white [&_header_button]:text-white [&_header_button:hover]:bg-white/15">
    <AdminDialog title="Importación asistida desde Word (.docx)" size={current && preview ? "xl" : "lg"} busy={!!busy} onClose={onClose}
      description={<>
        <FileText aria-hidden="true" className="absolute start-0 top-1/2 size-9 -translate-y-1/2 rounded-xl bg-white/15 p-2" />
        Revisa los datos y elige qué bloques usar. Podrás editarlos antes de guardar.
      </>}
      footer={<>
        {preview && !mismatch && !!available.length && <button type="button" className={buttonSecondary} disabled={!!busy}
          onClick={() => { setQuotaError(undefined); setSelected(selected.length ? [] : available); }}>{selected.length ? "Limpiar selección" : "Seleccionar todos"}</button>}
        {preview && !mismatch && <span className="me-auto self-center text-xs font-semibold text-mt-secondary" role="status">{selected.length} de {available.length} seleccionados</span>}
        <button type="button" className={buttonSecondary} disabled={!!busy} onClick={onClose}>Cancelar</button>
        <button type="button" className={buttonPrimary} disabled={!!busy || !!mismatch || !selected.length} onClick={applyWord}>Usar bloques seleccionados</button>
      </>}>
      <div className="grid gap-3">
        <div className="flex items-center gap-3 rounded-xl border border-mt-border bg-mt-canvas p-3">
          <FileText className="size-5 shrink-0 text-mt-blue" aria-hidden="true" />
          <div className="min-w-0 flex-1"><p className="font-bold wrap-anywhere">{name || "Ficha del programa"}</p>
            <p className="text-xs text-mt-secondary">Word (.docx) · Hasta 10 MB</p></div>
          <input hidden type="file" accept=".docx" ref={input} aria-label="Archivo Word" onChange={(event) => {
            const upload = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (upload) return readWordFile(upload);
          }} />
          <button className={buttonSecondary} type="button" data-initial-focus disabled={!!busy} onClick={() => input.current?.click()}>
            <Upload className="size-4" aria-hidden="true" />{name ? "Elegir otro archivo" : "Elegir archivo"}</button>
        </div>
        {busy && <p role="status">{busy}</p>}
        {(error || preview) && <div ref={summary} tabIndex={-1} className="w-fit scroll-mt-24 rounded-md text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mt-blue">
          {error || mismatch ? <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">{error || mismatch}</p> :
          <p role="status">{available.length ? `Análisis completo · ${available.length} de ${visible.length} bloques disponibles` : "No encontramos bloques que puedas aplicar."}</p>}
        </div>}
        {preview && !mismatch && <>
          {dirty && <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Hay cambios sin guardar. Revisa los valores del editor antes de reemplazarlos.</p>}
          {preview.issues.filter(({ code }) => code !== "departure_dates" || visible.includes("departures")).map((issue, index) => <div key={index} className="flex items-center gap-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
            {wordNotice(issue)}{issue.code === "departure_dates" && <button type="button" className={`${buttonSecondary} shrink-0`}
              onClick={() => downloadCsv("plantilla-salidas.csv", encodeCsv("departures"))}><Download className="size-4" aria-hidden="true" />Plantilla CSV</button>}
          </div>)}
          {visible.map((key) => {
            const { confidence, issues, data } = preview.blocks[key];
            const { icon: Icon, tone } = confidenceStyles[confidence];
            const disabled = !available.includes(key);
            const checked = selected.includes(key);
            const details = current?.[key] ? wordDetails(current[key], fields) : [];
            const proposal = wordDetails(data, fields, key === "general" ? preview.blocks.general.source : undefined);
            const global = key === "conditions" && (current?.useGlobalConditions ?? !current) &&
              preview.blocks.conditions.data.some(({ kind }) => kind === "condicion");
            return <section key={key} className={`min-w-0 rounded-xl border px-3 ${disabled ? "" : "pb-3"} ${checked ? "border-mt-blue ring-1 ring-mt-blue" : "border-mt-border"}`}>
              <label className={`flex min-h-11 items-center gap-2 font-bold ${disabled ? "cursor-not-allowed text-mt-secondary" : "cursor-pointer"}`}>
                <span className="relative -ms-3 -me-2 grid size-11 place-items-center">
                  <input type="checkbox" aria-label={wordLabels[key]} aria-describedby={`word-${key}`} checked={checked} disabled={disabled || !!busy}
                    className="peer absolute inset-0 size-11 cursor-[inherit] opacity-0"
                    onChange={() => {
                      if (key === "departures") setQuotaError(undefined);
                      setSelected(checked ? selected.filter((item) => item !== key) : [...selected, key]);
                    }} />
                  <span className="grid size-5 place-items-center rounded border border-slate-500 peer-checked:border-mt-blue peer-checked:bg-mt-blue peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mt-blue peer-disabled:bg-slate-100">
                    {checked && <Check aria-hidden="true" className="size-4 text-white" />}</span>
                </span>
                {wordLabels[key]}{Array.isArray(data) && data.length > 0 && ` (${data.length})`}<span id={`word-${key}`} className={`${pill} ms-auto ${tone}`}>
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />{confidence}
                </span>
              </label>
              {!disabled && <>
                {key === "departures" ? <>
                  <p className="mb-2 text-xs text-mt-secondary">Solo se añaden fechas nuevas, en borrador. Escribe el cupo de cada salida.</p>
                  {departures.some(row => !byDate?.has(row.date)) && <div className="mb-3 flex items-start gap-2">
                    <label className="flex items-start gap-2 text-xs font-bold text-mt-secondary">
                      <span className="flex min-h-11 items-center">{allQuotaLabel}</span>
                      <span>{quotaInput("all", allQuotaLabel)}</span>
                    </label>
                    <button type="button" className={buttonSecondary} disabled={quotasDisabled} onClick={applyToAll}>Aplicar a todas</button>
                  </div>}
                  <div role="region" aria-label="Fechas de salida y precios">
                    {departureTable(departures, byDate, quotaInput)}
                  </div>
                </> : <>
                  {current && replacements[key] && <p className="mb-2 text-xs text-mt-secondary">{replacements[key]}</p>}
                  {global && <p className="mb-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">La ficha pública usa la plantilla global.
                    Para mostrar las condiciones propias del Word, desactiva «Usar plantilla global de Megatravel» en el editor.</p>}
                  <div className={`grid gap-2 text-xs leading-5 wrap-anywhere ${current ? "grid-cols-2" : ""}`}>
                    {current && <div className="min-w-0 rounded-lg bg-mt-canvas p-3"><h3 className="mb-1 font-bold text-mt-secondary">En el editor</h3>
                      <ul>{details.length ? details : <li>Sin datos</li>}</ul></div>}
                    <div className="min-w-0 rounded-lg bg-mt-canvas p-3"><h3 className="mb-1 font-bold text-mt-blue">Del Word</h3>
                      <ul>{proposal}</ul>
                      {key === "general" && preview.blocks.general.source?.flightLabel && !preview.blocks.general.data.flightLabel &&
                        <p className="mt-1">Texto de vuelo del Word · {preview.blocks.general.source.flightLabel} · Sin equivalencia. Se conserva la selección manual.</p>}
                    </div>
                  </div>
                </>}
              </>}
              {issues.filter(({ code }) => code !== "not_detected").map((issue, index) =>
                <p className="my-1 text-xs leading-5 wrap-anywhere text-amber-900" key={index}>{wordNotice(issue)}</p>)}
            </section>;
          })}
        </>}
      </div>
    </AdminDialog>
  </div>;
}
