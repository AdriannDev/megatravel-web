"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProgramListItem } from "../../../../lib/content/editor";
import { formatMtpe } from "../../../../lib/content/mtpe";
import { ConfirmDelete } from "../../_ui/confirm-delete";
import { confirmDelete, previewDelete } from "../actions";
import { cardAction } from "./new";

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
          description={`Se eliminará «${program.title}» y todas sus salidas del Panel.`}
          preview={() => previewDelete("program", program.id)}
          confirm={(confirmation) => confirmDelete("program", program.id, confirmation)}
          onDeleted={deleted} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
