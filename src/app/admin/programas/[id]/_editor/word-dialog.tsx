"use client";

import { Check, CircleCheck, CircleMinus, Download, FileText, TriangleAlert, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import { encodeCsv } from "../../../../../lib/imports/csv";
import type { WordBlockId, WordPreview } from "../../../../../lib/imports/word";
import { downloadCsv } from "../../../_inicio/exportar";
import { AdminDialog } from "../../../_ui/dialog";
import { buttonPrimary, buttonSecondary, pill } from "../../../_ui/styles";

export type WordSelection = { [K in WordBlockId]?: WordPreview["blocks"][K]["data"] };
type WordComparison = Omit<WordSelection, "rates"> & { rates?: { label: string; amount: string }[] };
export type WordFile = { name: string; preview: WordPreview };
const existingLabels = { general: "Datos generales", includes: "Incluye", excludes: "No incluye", itinerary: "Itinerario", hotels: "Hoteles", rates: "Tarifas" };
const blocks = Object.keys(existingLabels) as (keyof typeof existingLabels)[];
export const wordLabels = {
  ...existingLabels, supplements: "Suplementos", notes: "Notas", departures: "Salidas",
  tours: "Tours opcionales", conditions: "Requisitos y condiciones",
};
const generalKeys = ["mtpeCode", "title", "days", "nights", "destination", "recorrido", "cities", "countries", "airlines", "flightLabel", "airRoute"] as const;
const wordFields: Record<string, string> = {
  mtpeCode: "Código MTPE", title: "Título", days: "Días", nights: "Noches", destination: "Destino", recorrido: "Recorrido", cities: "Ciudades",
  countries: "Países", airlines: "Aerolíneas", flightLabel: "Vuelo", airRoute: "Ruta aérea", country: "País", city: "Ciudad",
  hotel: "Hotel", hotelCategory: "Categoría", label: "Concepto", amount: "Importe", day: "Día", body: "Descripción",
};
const confidenceStyles = {
  Alta: { icon: CircleCheck, tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  Revisar: { icon: TriangleAlert, tone: "border-amber-200 bg-amber-50 text-amber-900" },
  "No detectado": { icon: CircleMinus, tone: "border-slate-200 bg-slate-100 text-slate-700" },
};

function wordDetails(data: WordSelection[(typeof blocks)[number]] | WordComparison["rates"], fields: (typeof generalKeys)[number][],
  source?: WordPreview["blocks"]["general"]["source"]) {
  if (!Array.isArray(data)) return fields.map((key) => {
    const value = data?.[key];
    const text = Array.isArray(value) ? value.join(", ") : String(value ?? "");
    const candidate = key === "title" || key === "cities" || key === "flightLabel" ? source?.[key] : undefined;
    const original = Array.isArray(candidate) ? candidate.join(", ") : candidate;
    return <li key={key} className="wrap-anywhere"><span className="font-semibold">{wordFields[key]}</span> · {original && text && original !== text &&
      <><span className="text-mt-secondary">{original}</span> → <span className="sr-only">Se guardará como </span></>}{text || "—"}</li>;
  });
  return data.map((row, index) => <li key={index}>{
    "day" in row ? <><strong>Día {row.day} · {row.title}</strong> {row.body}</> :
    "hotel" in row ? [row.hotel, row.hotelCategory, row.city, row.country].join(" · ") :
    "amount" in row ? `${row.label} · USD ${row.amount}` : row.body
  }</li>);
}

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
  const preview = file?.preview;
  const code = preview?.blocks.general.data.mtpeCode;
  const existing = current?.general?.mtpeCode;
  const fields = generalKeys.filter((key) =>
    String(current?.general?.[key] ?? "").trim() || String(preview?.blocks.general.data[key] ?? "").trim());
  const mismatch = code !== undefined && existing !== undefined && code !== existing
    ? `El Word corresponde a ${formatMtpe(code)} y estás editando ${formatMtpe(existing)}. Elige el archivo de este programa.` : "";
  const available = blocks.filter((key) => {
    const block = preview?.blocks[key];
    if (!block || block.confidence === "No detectado") return false;
    if (Array.isArray(block.data)) return block.data.length > 0;
    return Object.entries(block.data).some(([field, value]) =>
      !["recorrido", "countries", "airlines"].includes(field) && (!current || field !== "mtpeCode") && String(value ?? "").trim());
  });

  useEffect(() => {
    if (!busy && (file || error)) summary.current?.focus();
  }, [busy, file, error]);

  async function readWordFile(upload: File) {
    setName(upload.name);
    setSelected([]);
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
    setBusy("Preparando los cambios…");
    try {
      const selection = Object.fromEntries(selected.map((key) => [key, file.preview.blocks[key].data]));
      setError(await onApply(selection, file) ?? "");
    } catch {
      setError("No pudimos aplicar los bloques. Vuelve a intentarlo.");
    } finally {
      setBusy("");
    }
  }

  return <div className="contents [&_header]:bg-mt-blue-dark [&_header>div]:relative [&_header>div]:ps-12 [&_header_h2]:text-white [&_header_p]:text-white [&_header_button]:text-white [&_header_button:hover]:bg-white/15">
    <AdminDialog title="Importación asistida desde Word (.docx)" size="lg" busy={!!busy} onClose={onClose}
      description={<>
        <FileText aria-hidden="true" className="absolute start-0 top-1/2 size-9 -translate-y-1/2 rounded-xl bg-white/15 p-2" />
        Revisa los datos y elige qué bloques usar. Podrás editarlos antes de guardar.
      </>}
      footer={<>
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
          <p role="status">{available.length ? `Análisis completo · ${available.length} de ${blocks.length} bloques disponibles` : "No encontramos bloques que puedas aplicar."}</p>}
        </div>}
        {preview && !mismatch && <>
          {dirty && <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Hay cambios sin guardar. Los datos seleccionados sustituirán los valores que ves en el editor.</p>}
          {preview.issues.map(({ code, message }, index) => <div key={index} className="flex items-center gap-3 rounded-lg bg-mt-blue-soft px-3 py-2 text-xs text-mt-ink">
            {message}{code === "departure_dates" && <button type="button" className={`${buttonSecondary} shrink-0`}
              onClick={() => downloadCsv("plantilla-salidas.csv", encodeCsv("departures"))}><Download className="size-4" aria-hidden="true" />Plantilla CSV</button>}
          </div>)}
          {blocks.map((key) => {
            const { confidence, issues, data } = preview.blocks[key];
            const { icon: Icon, tone } = confidenceStyles[confidence];
            const disabled = !available.includes(key);
            const checked = selected.includes(key);
            const details = current?.[key] ? wordDetails(current[key], fields) : [];
            const proposal = wordDetails(data, fields, key === "general" ? preview.blocks.general.source : undefined);
            return <section key={key} className={`min-w-0 rounded-xl border p-3 pt-1 ${checked ? "border-mt-blue ring-1 ring-mt-blue" : "border-mt-border"}`}>
              <label className={`flex min-h-11 items-center gap-2 font-bold ${disabled ? "cursor-not-allowed text-mt-secondary" : "cursor-pointer"}`}>
                <span className="relative -ms-3 -me-2 grid size-11 place-items-center">
                  <input type="checkbox" aria-label={wordLabels[key]} aria-describedby={`word-${key}`} checked={checked} disabled={disabled || !!busy}
                    className="peer absolute inset-0 size-11 cursor-[inherit] opacity-0"
                    onChange={() => setSelected(checked ? selected.filter((item) => item !== key) : [...selected, key])} />
                  <span className="grid size-5 place-items-center rounded border border-slate-500 peer-checked:border-mt-blue peer-checked:bg-mt-blue peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mt-blue peer-disabled:bg-slate-100">
                    {checked && <Check aria-hidden="true" className="size-4 text-white" />}</span>
                </span>
                {wordLabels[key]}<span id={`word-${key}`} className={`${pill} ms-auto ${tone}`}>
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />{confidence}
                </span>
              </label>
              <div className={`grid gap-2 text-xs leading-5 wrap-anywhere ${current ? "grid-cols-2" : ""}`}>
                {current && <div className="rounded-lg bg-mt-canvas p-3"><h3 className="mb-1 font-bold text-mt-secondary">En el editor</h3>
                  <ul>{details.length ? details : <li>Sin datos</li>}</ul></div>}
                <div className="rounded-lg bg-mt-canvas p-3"><h3 className="mb-1 font-bold text-mt-blue">Del Word</h3>
                  <ul>{proposal.length ? proposal : <li>Sin datos</li>}</ul>
                  {key === "general" && preview.blocks.general.source?.flightLabel && !preview.blocks.general.data.flightLabel &&
                    <p className="mt-1">Texto de vuelo del Word · {preview.blocks.general.source.flightLabel} · Sin equivalencia. Se conserva la selección manual.</p>}
                  {issues.map(({ field, row, message }, index) => <p className="mt-1 text-amber-900" key={index}>
                    {row !== undefined && `Fila ${row} · `}{field && wordFields[field] && `${wordFields[field]} · `}{message}</p>)}
                  {disabled && !issues.length && <p>No hay datos aplicables en este bloque.</p>}
                </div>
              </div>
            </section>;
          })}
        </>}
      </div>
    </AdminDialog>
  </div>;
}
