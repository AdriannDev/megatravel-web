"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Confirmation } from "../../../../lib/content/delete";
import type { ProgramListItem } from "../../../../lib/content/editor";
import { formatMtpe } from "../../../../lib/content/mtpe";
import { ConfirmDelete } from "../../_ui/confirm-delete";
import { confirmDelete, previewDelete } from "../actions";
import { cardAction } from "./new";

const labels: Record<string, string> = {
  programs: "Programas", departures: "Salidas", program_rates: "Tarifas", supplements: "Suplementos",
  itinerary_days: "Días de itinerario", program_list_items: "Elementos de las listas", program_hotels: "Hoteles",
  optional_tours: "Tours opcionales", program_countries: "Países", program_categories: "Categorías",
  program_airlines: "Aerolíneas", quota_history: "Registros de cupos", program_related: "Programas relacionados",
};

/** Cascade counts of a delete preview; still used by the departures batch delete (`_inicio/lote.tsx`). */
export function CascadeCounts({ counts }: { counts: Confirmation["counts"] }) {
  return <dl>{Object.entries(counts).map(([type, count]) => (
    <div key={type} className="flex justify-between gap-2"><dt>{labels[type] ?? type}</dt><dd>{count}</dd></div>
  ))}</dl>;
}

/** «Eliminar» for the Administrador only (the caller decides): two steps with the cascade count (brechas C8). */
export default function DeleteProgram({ program, nextId, returnHref }: {
  program: Pick<ProgramListItem, "id" | "title" | "mtpeCode">; nextId?: string; returnHref?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  function deleted() {
    setOpen(false);
    if (returnHref) return router.replace(returnHref);
    // After the dialog returns focus to the trigger, move it to the next card before this one disappears.
    setTimeout(() => (document.getElementById(`programa-${nextId}`) ?? document.getElementById("titulo-programas"))?.focus());
    router.refresh();
  }

  return (
    <>
      <button type="button" aria-label={`Eliminar ${program.title}`} onClick={() => setOpen(true)}
        className={`${cardAction} text-rose-700 hover:bg-rose-50`}>
        <Trash2 className="size-3.5" aria-hidden="true" />Eliminar
      </button>
      {open && (
        <ConfirmDelete title={`¿Eliminar ${formatMtpe(program.mtpeCode)}?`} confirmLabel="Eliminar programa"
          description={`Se eliminará «${program.title}» y todas sus salidas del CMS.`}
          preview={() => previewDelete("program", program.id)}
          confirm={(confirmation) => confirmDelete("program", program.id, confirmation)}
          onDeleted={deleted} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
