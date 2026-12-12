"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import type { Confirmation } from "../../../../lib/content/delete";
import type { ProgramListItem } from "../../../../lib/content/editor";
import { formatMtpe } from "../../../../lib/content/mtpe";
import { confirmDelete, previewDelete } from "../actions";

const labels: Record<string, string> = {
  programs: "Programas", departures: "Salidas", program_rates: "Tarifas", supplements: "Suplementos",
  itinerary_days: "Días de itinerario", program_list_items: "Elementos de las listas", program_hotels: "Hoteles",
  optional_tours: "Tours opcionales", program_countries: "Países", program_categories: "Categorías",
  program_airlines: "Aerolíneas", quota_history: "Registros de cupos", program_related: "Programas relacionados",
};
const control = "min-h-11 min-w-11 rounded-lg px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";
const connectionError = "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar";

export async function removeProgram(id: string, confirmation?: Confirmation) {
  if (!confirmation) return previewDelete("program", id);
  const result = await confirmDelete("program", id, confirmation).catch(() => ({ error: "connection" } as const));
  return "error" in result && result.error === "conflict" ? previewDelete("program", id) : result;
}

export function CascadeCounts({ counts }: { counts: Confirmation["counts"] }) {
  return <dl>{Object.entries(counts).map(([type, count]) => (
    <div key={type} className="flex justify-between gap-2"><dt>{labels[type] ?? type}</dt><dd>{count}</dd></div>
  ))}</dl>;
}

export default function DeleteProgram({ program, nextId, returnHref }: {
  program: Pick<ProgramListItem, "id" | "title" | "mtpeCode">; nextId?: string; returnHref?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const title = useId();
  const router = useRouter();
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function load(current?: Confirmation) {
    const version = ++request.current;
    setError("");
    setConfirmation(current);
    startTransition(async () => {
      try {
        const result = await removeProgram(program.id, current);
        if (version !== request.current || !dialog.current?.open) return;
        if ("counts" in result) {
          setConfirmation(result);
          if (current) setError("Los datos cambiaron. Revisa la versión actual antes de guardar");
        } else if ("deleted" in result || result.error === "conflict") {
          dialog.current.close();
          if (returnHref) return router.replace(returnHref);
          (document.getElementById(`programa-${nextId}`) ?? document.getElementById("titulo-programas"))?.focus();
          router.refresh();
        } else {
          setConfirmation(undefined);
          setError(result.error === "connection" ? connectionError
            : result.error === "forbidden" ? "Tu rol no permite realizar esta acción" : "No se pudo cargar esta sección");
        }
      } catch {
        if (version !== request.current) return;
        setConfirmation(undefined);
        setError("No se pudo cargar esta sección");
      }
    });
  }

  const saving = pending && !!confirmation;
  return (
    <>
      <button type="button" aria-label={`Eliminar ${program.title}`} className={`${control} text-cms-danger hover:underline`}
        onClick={(event) => {
          event.currentTarget.focus();
          dialog.current?.showModal();
          cancelButton.current?.focus();
          load();
        }}>Eliminar</button>
      <dialog ref={dialog} aria-labelledby={title} onCancel={(event) => { if (saving) event.preventDefault(); }}
        className="m-auto max-h-full w-full max-w-md overflow-y-auto rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink">
        <div className="grid gap-2">
          <h2 id={title} className="text-xl font-semibold">Eliminar {program.title}</h2>
          <p>{formatMtpe(program.mtpeCode)} · Esta eliminación es permanente</p>
          {confirmation && <CascadeCounts counts={confirmation.counts} />}
          {error && <p role="alert" className="text-cms-danger">{error}</p>}
          {pending && <p role="status">{saving ? "Guardando…" : "Cargando"}</p>}
          <div className="flex flex-wrap gap-2">
            <button ref={cancelButton} type="button" disabled={saving} className={`${control} border border-cms-border`} onClick={() => dialog.current?.close()}>Cancelar</button>
            {error && !confirmation && <button type="button" className={`${control} underline`} onClick={() => load()}>
              {error === connectionError ? "Ver datos actuales" : "Reintentar"}</button>}
            <button type="button" disabled={pending || !confirmation} className={`${control} bg-cms-danger text-cms-on-danger`}
              onClick={() => { if (confirmation && !pending) load(confirmation); }}>Eliminar</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
