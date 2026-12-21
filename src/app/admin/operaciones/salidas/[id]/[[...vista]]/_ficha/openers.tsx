"use client";

import { CircleCheck, CirclePlus, Pencil } from "lucide-react";
import { useState } from "react";
import type { DeadlineView } from "../../../../../../../lib/operations/detail";
import type { OperationRow } from "../../../../../../../lib/operations/rows";
import { buttonPrimary, buttonSecondary } from "../../../../../_ui/styles";
import { AlertLevelBadge } from "../../../../_ui/alert-level";
import { formatDate } from "../../../../consolidado/_consolidado/model";
import { cell, cellMeta, Empty, Sheet } from "../../../../programas/_programas/sheet";
import { formatTime } from "./format";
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

const DAY = 86_400_000;

export function DeadlineActions({ row, deadlines, today, canWrite }: {
  row: OperationRow; deadlines: DeadlineView[]; today: string; canWrite: boolean;
}) {
  const [opened, setOpened] = useState<DeadlineView | null>(null);
  const current = opened && (deadlines.find(({ id }) => id === opened.id) ?? { ...opened, dueOn: null });

  return <>
      {deadlines.length ? (
        <Sheet label="Tabla de plazos de devolución" headers={["Concepto", "Fecha límite", "Alerta", "Gestión"]}>
          {deadlines.map((deadline) => {
            const closable = !deadline.closedAt && deadline.dueOn !== null;
            return (
              <tr key={deadline.id ?? deadline.label} className="mt-excel-data-row bg-white">
                <td className={cell}>{deadline.label}</td>
                <td className={`${cell} whitespace-nowrap`}>{formatDate(deadline.dueOn)}</td>
                <td className="h-px p-0">
                  {deadline.level && <AlertLevelBadge level={deadline.level}
                    daysLeft={deadline.dueOn ? Math.round((Date.parse(deadline.dueOn) - Date.parse(today)) / DAY) : null} />}
                </td>
                <td className={cell}>
                  {deadline.closedAt
                    ? <span className="wrap-anywhere">{deadline.resolution}<small className={cellMeta}>{formatTime(deadline.closedAt)}</small></span>
                    : closable && canWrite
                      ? <button type="button" className={`${buttonSecondary} -my-1.5`} onClick={() => setOpened(deadline)}
                          aria-label={`Registrar acción: ${deadline.label}`}><CircleCheck size={15} aria-hidden="true" /> Registrar acción</button>
                      : <span className="text-mt-muted">—</span>}
                </td>
              </tr>
            );
          })}
        </Sheet>
      ) : <Empty>Producto aún no ha configurado los plazos de esta salida.</Empty>}
    {canWrite && current && <DeadlineActionEditor row={row} deadline={current} onClose={() => setOpened(null)} />}
  </>;
}
