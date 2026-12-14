"use client";

import { CircleCheck, CirclePlus, Pencil } from "lucide-react";
import { useState } from "react";
import type { DeadlineView } from "../../../../../../../lib/operations/detail";
import type { OperationRow } from "../../../../../../../lib/operations/rows";
import { buttonPrimary, buttonSecondary } from "../../../../../_ui/styles";
import { DeadlineActionEditor } from "../../../../_editors/deadline-action-editor";
import { MovementEditor } from "../../../../_editors/movement-editor";
import { OperationEditor } from "../../../../_editors/operation-editor";

// Client buttons of the server-rendered views: each one mounts its dialog (the views only render them for roles that may write, UX5).

export function MovementButton({ row }: { row: OperationRow }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={buttonPrimary} onClick={() => setOpen(true)}><CirclePlus size={16} aria-hidden="true" /> Registrar movimiento</button>
    {open && <MovementEditor row={row} onClose={() => setOpen(false)} />}
  </>;
}

/** «Editar datos»: Task 4's OperationEditor, which saves through `saveOperationAction` (D9). */
export function EditDataButton({ row, deadlines, canEditState }: { row: OperationRow; deadlines: DeadlineView[]; canEditState: boolean }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={buttonSecondary} onClick={() => setOpen(true)}><Pencil size={15} aria-hidden="true" /> Editar datos</button>
    {open && <OperationEditor row={row} deadlines={deadlines} canEditState={canEditState} onClose={() => setOpen(false)} />}
  </>;
}

export function DeadlineActionButton({ row, deadline }: { row: OperationRow; deadline: DeadlineView }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={`${buttonSecondary} -my-1.5`} onClick={() => setOpen(true)} aria-label={`Registrar acción: ${deadline.label}`}>
      <CircleCheck size={15} aria-hidden="true" /> Registrar acción
    </button>
    {open && <DeadlineActionEditor row={row} deadline={deadline} onClose={() => setOpen(false)} />}
  </>;
}
