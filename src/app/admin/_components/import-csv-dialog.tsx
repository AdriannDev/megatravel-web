"use client";

import { AlertCircle, CheckCircle2, Download, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { previewCsvImport } from "../../../lib/content/import-csv";
import { formatMtpe } from "../../../lib/content/mtpe";
import { CSV_MAX_BYTES, encodeCsv, type CsvDataset } from "../../../lib/imports/csv";
import { downloadCsv } from "../_inicio/exportar";
import { AdminDialog } from "../_ui/dialog";
import { buttonPrimary, buttonSecondary } from "../_ui/styles";

type CsvResponse = Pick<Awaited<ReturnType<typeof previewCsvImport>>, "rows" | "counts"> & { proof?: string | null };
type CsvRow = CsvResponse["rows"][number];
const actions = { create: "Alta", update: "Cambio", unchanged: "Sin cambios", error: "Error" };
const fields: Record<string, string> = {
  precio_doble: "Precio doble", precio_anterior: "Precio anterior", mostrar_cupo: "Mostrar cupo",
  dias_antes_retiro: "Días antes del retiro", condicion_precio: "Condición de precio", cupo_inicial: "Cupo inicial",
  titulo: "Título", dias: "Días", noches: "Noches", destino: "Destino",
};

function displayValue(value: CsvRow["fields"][string]) {
  if (value === null) return "Sin valor";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  return String(value);
}

function CsvTable({ rows, applied }: { rows: CsvRow[]; applied: boolean }) {
  return <table className="mt-excel-grid mt-4 w-full table-fixed text-left text-xs wrap-anywhere">
    <caption className="sr-only">{applied ? "Resultado por fila" : "Vista previa por fila"}</caption>
    <thead><tr>
      {["Fila", "MTPE", "Acción", "Detalle"].map((title, index) =>
        <th key={title} scope="col" className="sticky top-0 z-10 p-3" style={{ width: ["8%", "21%", "16%", "55%"][index] }}>{title}</th>)}
    </tr></thead>
    <tbody>{rows.map((row) => {
      const mtpe = typeof row.fields.mtpe === "number" ? formatMtpe(row.fields.mtpe) : row.key;
      return <tr className="mt-excel-data-row align-top" key={row.line}>
        <th scope="row" className="border-b border-mt-border p-3">{row.line}</th>
        <td className="p-3">
          <strong>{mtpe || "Sin MTPE"}</strong>
          {row.fields.fecha_salida && <div className="mt-1 text-mt-secondary">{row.fields.fecha_salida}</div>}
        </td>
        <td className="p-3">
          <strong className={row.action === "error" ? "text-rose-800" : "text-mt-ink"}>{actions[row.action]}</strong>
          {row.state === "borrador" && <p className="mt-1">Borrador</p>}
          {row.published && <p className="mt-1">Publicada</p>}
        </td>
        <td className="space-y-1 p-3">
          {row.errors.map(({ column, message }, index) => <p className="text-rose-800" key={index}>
            <strong>{column}</strong> · {message}
          </p>)}
          {row.action === "unchanged" && "Se conservan los valores actuales."}
          {Object.entries(row.fields).map(([key, value]) => fields[key] && <p key={key} className="whitespace-pre-wrap wrap-anywhere">
            <span className="text-mt-secondary">{fields[key]} </span>
            {row.previous && key in row.previous && <>
              <span className="sr-only">Anterior </span>{displayValue(row.previous[key])}
              <span aria-hidden="true"> → </span><span className="sr-only">Propuesto </span>
            </>}
            <strong>{displayValue(value)}</strong>
          </p>)}
          {row.id && row.version !== undefined && !row.href && <p className="text-mt-secondary">
            ID {row.id} · Versión {row.version}
          </p>}
          {row.href && <a href={row.href} className="inline-flex min-h-11 items-center font-bold text-mt-blue underline underline-offset-4">
            {applied ? "Abrir borrador" : "Abrir programa"}<span className="sr-only"> {mtpe}</span>
          </a>}
        </td>
      </tr>;
    })}</tbody>
  </table>;
}

function CsvReview({ data, applied, programs }: { data: CsvResponse; applied: boolean; programs: boolean }) {
  const { create, update, unchanged, error, publishedUpdates } = data.counts;
  const Icon = error ? AlertCircle : CheckCircle2;
  const title = applied ? "Importación aplicada" : error ? "Corrige el CSV y vuelve a previsualizar"
    : create + update ? "Vista previa válida" : "No hay cambios para aplicar";
  return (
    <div role={error ? "alert" : "status"} className={`rounded-xl border p-3.5 ${error
      ? "border-rose-200 bg-rose-50 text-rose-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
      <h3 className="flex items-center gap-2 font-bold"><Icon className="size-4" aria-hidden="true" />{title}</h3>
      <p className="mt-1 tabular-nums">Altas {create} · Cambios {update} · Sin cambios {unchanged} · Errores {error}</p>
      {error > 0 && <p>No se aplicará ninguna fila hasta corregir el archivo completo.</p>}
      {!applied && !error && create + update > 0 && <p className="mt-1">
        {create > 0 && `Se creará${create === 1 ? "" : "n"} ${create} ${programs ? "programa" : "salida"}${create === 1 ? "" : "s"} en borrador. `}
        {update > 0 && `Se actualizará${update === 1 ? "" : "n"} ${update} salida${update === 1 ? "" : "s"}. `}
        {!programs && (publishedUpdates
          ? `Los cambios en ${publishedUpdates} ${publishedUpdates === 1 ? "salida publicada" : "salidas publicadas"} serán visibles en la web.`
          : "No se modificarán salidas publicadas.")}
      </p>}
    </div>
  );
}

export function ImportCsvDialog({ dataset, children, onClose }: {
  dataset: CsvDataset; children?: ReactNode; onClose: () => void;
}) {
  const router = useRouter();
  const programs = dataset === "programs";
  const name = programs ? "programas" : "salidas";
  const picker = useRef<HTMLInputElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<CsvResponse>();
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const canApply = data?.proof && !data.counts.error && data.counts.create + data.counts.update > 0;

  useEffect(() => {
    if (data || error) summary.current?.focus();
  }, [data, error]);

  function select(files: FileList | null) {
    if (pending.current || !files?.length) return;
    const chosen = files[0];
    const invalid = files.length !== 1 || !/\.csv$/i.test(chosen.name) ? "Elige un solo archivo CSV."
      : chosen.size > CSV_MAX_BYTES ? "Elige un CSV de hasta 1 MiB." : "";
    setFile(invalid ? undefined : chosen);
    setError(invalid);
    setData(undefined);
  }

  async function submit() {
    if (!file || pending.current || applied || (data && !canApply)) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("dataset", dataset);
      form.set("phase", data ? "confirm" : "preview");
      form.set("file", file);
      if (data?.proof) form.set("proof", data.proof);
      const response = await fetch("/api/admin/importaciones/csv", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) {
        const { message, line } = result.error;
        setData(undefined);
        setError(line ? `Fila ${line} · ${message}` : message);
        return;
      }
      setData(result.data);
      if (data) {
        setApplied(true);
        router.refresh();
      }
    } catch {
      setData(undefined);
      setError("No se pudo verificar el resultado. Revisa la conexión y vuelve a previsualizar el CSV.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <AdminDialog title={programs ? "Importar programas (CSV)" : "Importar / Exportar CSV"}
    size={data ? "xl" : "lg"} onClose={onClose} busy={busy}
    footer={<>
      <button type="button" className={buttonSecondary} disabled={busy} onClick={onClose}>
        {applied ? "Volver al listado" : "Cancelar"}
      </button>
      {!applied && <button type="button" className={buttonPrimary} disabled={busy || !file || (!!data && !canApply)} onClick={submit}>
        {busy ? (data ? "Aplicando…" : "Analizando…") : data ? "Aplicar importación" : error && file ? "Volver a previsualizar" : "Previsualizar"}
      </button>}
    </>}>
    {!applied && <div className={`flex flex-wrap items-center justify-center gap-3 rounded-xl border border-dashed p-4 ${data ? "mb-4" : ""} ${dragging
      ? "border-mt-blue bg-mt-blue-soft" : "border-mt-border-strong bg-mt-canvas"}`}
      onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files); }}>
      {!data && <Upload className="size-6 text-mt-blue" aria-hidden="true" />}
      <div className={data ? "min-w-0 flex-1" : "w-full text-center"}>
        <p role="status" className="font-bold wrap-anywhere">{file?.name ?? `Arrastra aquí tu CSV de ${name}`}</p>
        <p className="mt-1 text-xs text-mt-secondary">CSV UTF-8 · Hasta 1 MiB y {programs ? 100 : 500} {name}</p>
      </div>
      <input hidden type="file" accept=".csv,text/csv" ref={picker} onChange={(event) => {
        select(event.currentTarget.files);
        event.currentTarget.value = "";
      }} />
      <button type="button" data-initial-focus disabled={busy} className={buttonSecondary} onClick={() => picker.current?.click()}>
        {file ? "Elegir otro archivo" : "Elegir archivo"}
      </button>
      {!data && <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-mt-blue hover:underline"
        onClick={() => downloadCsv(`plantilla-${name}.csv`, encodeCsv(dataset))}>
        <Download className="size-4" aria-hidden="true" />Descargar plantilla {programs && error ? "actual" : "vacía"}
      </button>}
    </div>}
    <p className="sr-only" role="status">{busy && (data ? "Aplicando importación" : "Analizando archivo")}</p>
    <div tabIndex={-1} ref={summary} className="rounded-xl empty:hidden">
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 font-semibold text-rose-900">{error}</p>}
      {data && <CsvReview data={data} applied={applied} programs={programs} />}
    </div>
    {data ? <CsvTable rows={data.rows} applied={applied} /> : children}
  </AdminDialog>;
}
