"use client";

import { Download, Upload } from "lucide-react";
import { useState } from "react";
import type { BoardRow } from "../../../lib/content/board";
import { ImportCsvDialog } from "../_components/import-csv-dialog";
import { buttonSecondary } from "../_ui/styles";
import { useToast } from "../_ui/toast";
import { departuresCsv, downloadCsv, editableCsv } from "./exportar";

export function CsvDialog({ rows, view, filterLabel, canWrite }: {
  rows: BoardRow[]; view: string; filterLabel: string; canWrite: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const { toast } = useToast();

  function download(editable: boolean) {
    try {
      const csv = editable ? editableCsv(rows) : departuresCsv(rows);
      downloadCsv(`megatravel-salidas-${view}${editable ? "-editar" : ""}.csv`, csv);
      const message = rows.length === 1 ? "Exportada 1 salida a CSV" : `Exportadas ${rows.length} salidas a CSV`;
      if (open) setNotice(message);
      else toast(message);
    } catch (error) {
      const message = error instanceof Error && "code" in error ? error.message : "No se pudo descargar el CSV. Inténtalo de nuevo.";
      if (open) setNotice(message);
      else toast(message, "error");
    }
  }

  const report = <button type="button" className={buttonSecondary} title="Exportar CSV" onClick={() => download(false)}>
    <Download className="size-4" aria-hidden="true" />Exportar reporte
  </button>;
  if (!canWrite) return report;
  return <>
    <button type="button" className={buttonSecondary} onClick={() => { setNotice(""); setOpen(true); }}>
      <Upload className="size-4" aria-hidden="true" />Importar / Exportar CSV
    </button>
    {open && <ImportCsvDialog dataset="departures" onClose={() => setOpen(false)}>
      <section className="mt-4 flex flex-wrap items-center gap-2 border-t border-mt-border pt-4" aria-label="Exportar salidas">
        <div className="min-w-0 flex-1 basis-44 wrap-anywhere">
          <h3 className="font-bold">Vista filtrada · {rows.length} {rows.length === 1 ? "salida" : "salidas"}</h3>
          <p className="text-xs text-mt-secondary">{filterLabel}</p>
        </div>
        {report}
        <button type="button" className={buttonSecondary} onClick={() => download(true)}>
          <Download className="size-4" aria-hidden="true" />Exportar para editar
        </button>
        <p role="status" className="w-full text-xs text-mt-secondary empty:hidden">{notice}</p>
      </section>
    </ImportCsvDialog>}
  </>;
}
