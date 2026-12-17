"use client";

import { Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BoardRow } from "../../../lib/content/board";
import type { Confirmation } from "../../../lib/content/delete";
import { ConfirmDelete } from "../_ui/confirm-delete";
import { AdminDialog } from "../_ui/dialog";
import { buttonPrimary, buttonSecondary, field } from "../_ui/styles";
import {
  assignPromotionAction, deleteDeparturesAction, previewDeleteDeparturesAction, publishDeparturesAction,
  retireDeparturesAction, updateQuotasAction,
} from "../salidas/actions";
import { QuotaDialog, RetireDialog, report } from "./edicion";
import type { Can } from "./salidas";

type Action = "cupos" | "promocion" | "publicar" | "retirar" | "eliminar";
const barButton = "inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-3 text-xs font-bold transition-colors";
const labelClass = "grid gap-1.5 text-xs font-bold text-mt-secondary";
const isClosed = (row: BoardRow) => row.opState === "cerrada" || row.opState === "anulada";
const targetsOf = (rows: BoardRow[]) => rows.map(({ id, version }) => ({ id, version }));

/** Floating batch bar of Salidas (prototype dark bar): only the actions the role can do; Reservas only «Asignar cupos». */
export function BatchBar({ rows, can, promotions, clear }: {
  rows: BoardRow[]; can: Can; promotions: [string, string][]; clear: () => void;
}) {
  const router = useRouter();
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const actions = ([
    ["cupos", "Asignar cupos", can.quota], ["promocion", "Aplicar promoción", can.promote],
    ["publicar", "Publicar", can.edit], ["retirar", "Retirar", can.edit], ["eliminar", "Eliminar", can.remove],
  ] as const).filter(([, , allowed]) => allowed);

  async function run(write: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      if (report(await write(), () => router.refresh(), success)) clear();
      setAction(null);
    } catch {
      report({ error: "connection" }, () => router.refresh(), "");
    } finally {
      setBusy(false);
    }
  }

  const count = `${rows.length} ${rows.length === 1 ? "salida" : "salidas"}`;
  const close = () => setAction(null);
  return <>
    <div role="toolbar" aria-label="Acciones en lote"
      className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-max flex-wrap items-center gap-2 rounded-2xl border border-mt-blue-dark bg-mt-ink px-4 py-2 text-white shadow-2xl sm:bottom-6">
      <p role="status" className="flex items-center gap-2 border-white/15 pe-3 text-xs font-bold sm:border-e">
        <span className="grid size-6 place-items-center rounded-full bg-mt-orange text-xs font-extrabold text-mt-ink-strong">{rows.length}</span>
        seleccionadas
      </p>
      {actions.map(([key, label]) => (
        <button key={key} type="button" onClick={() => setAction(key)} className={`${barButton} ${
          key === "eliminar" ? "bg-rose-700 hover:bg-rose-600" : key === "retirar" ? "bg-amber-800 hover:bg-amber-700" : "bg-white/10 hover:bg-white/20"}`}>
          {key === "eliminar" && <Trash2 className="size-3.5" aria-hidden="true" />}
          {label}
        </button>
      ))}
      <button type="button" aria-label="Cancelar selección" onClick={clear}
        className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
    {action === "cupos" && <QuotaDialog batch title="Asignar cupos en lote" description={count} busy={busy} close={close}
      save={(quota, reason, lastSeats) => run(() => updateQuotasAction(targetsOf(rows), quota, reason, lastSeats), `Cupos actualizados en ${count}`)} />}
    {action === "promocion" && <PromotionBatch count={count} promotions={promotions} busy={busy} close={close}
      save={(promotion) => run(() => assignPromotionAction(targetsOf(rows), promotion), promotion ? `Promoción aplicada a ${count}` : `Promoción quitada de ${count}`)} />}
    {action === "publicar" && <PublishBatch rows={rows} busy={busy} close={close}
      save={(pending) => run(() => publishDeparturesAction(targetsOf(pending)), `${pending.length} ${pending.length === 1 ? "salida publicada" : "salidas publicadas"}`)} />}
    {action === "retirar" && <RetireDialog title="Retirar salidas seleccionadas" busy={busy} close={close}
      description={`${count} · Dejarán de mostrarse en la web`}
      save={(reason) => run(() => retireDeparturesAction(targetsOf(rows.filter(({ state }) => state !== "retirado")), reason), `${count} retiradas`)} />}
    {action === "eliminar" && <ConfirmDelete title={`¿Eliminar ${count}?`}
      description="Las fechas seleccionadas se eliminarán del Panel. Esta acción es permanente."
      confirmLabel={rows.length === 1 ? "Eliminar salida" : "Eliminar salidas"}
      preview={() => previewDeleteDeparturesAction(targetsOf(rows)) as Promise<Confirmation | { error: string }>}
      confirm={(confirmation) => deleteDeparturesAction(targetsOf(rows), confirmation)}
      onDeleted={() => { report({}, () => router.refresh(), `${count} eliminadas`); clear(); close(); }}
      onClose={close} />}
  </>;
}

function PromotionBatch({ count, promotions, busy, close, save }: {
  count: string; promotions: [string, string][]; busy: boolean; close: () => void; save: (promotion: string | null) => void;
}) {
  const [value, setValue] = useState(promotions[0]?.[0] ?? "");
  return <AdminDialog title="Aplicar promoción en lote" description={count} busy={busy} onClose={close}
    footer={<>
      <button type="button" className={buttonSecondary} disabled={busy} onClick={close}>Cancelar</button>
      <button type="button" className={buttonPrimary} disabled={busy} onClick={() => save(value || null)}>{busy ? "Guardando…" : "Guardar"}</button>
    </>}>
    <label className={labelClass}>Selecciona promoción
      <select data-initial-focus className={field} value={value} onChange={(event) => setValue(event.currentTarget.value)}>
        <option value="">Quitar promoción</option>
        {promotions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  </AdminDialog>;
}

function PublishBatch({ rows, busy, close, save }: {
  rows: BoardRow[]; busy: boolean; close: () => void; save: (pending: BoardRow[]) => void;
}) {
  const closed = rows.filter(isClosed);
  const pending = rows.filter((row) => row.state !== "publicado" && !isClosed(row));
  const blocked = closed.length > 0 || pending.length === 0;
  return <AdminDialog alert title="Publicar salidas seleccionadas" busy={busy} onClose={close}
    description={`${pending.length} ${pending.length === 1 ? "salida pasará" : "salidas pasarán"} a Publicado y se verán en la web.`}
    footer={<>
      <button type="button" className={buttonSecondary} disabled={busy} onClick={close}>Cancelar</button>
      {!blocked && <button type="button" className={buttonPrimary} disabled={busy} onClick={() => save(pending)}>{busy ? "Guardando…" : "Publicar"}</button>}
    </>}>
    {closed.length > 0 ? <p role="alert" className="font-semibold text-rose-700">
      {closed.length} {closed.length === 1 ? "salida está cerrada" : "salidas están cerradas"} en Operaciones y no se {closed.length === 1 ? "puede" : "pueden"} publicar.
      Quítalas de la selección o reábrelas en Operaciones.
    </p> : pending.length === 0 ? <p>Todas las salidas seleccionadas ya están publicadas.</p>
      : <p className="text-mt-secondary">{rows.length > pending.length ? `${rows.length - pending.length} ya publicadas se mantienen igual.` : "Revisa la selección antes de confirmar."}</p>}
  </AdminDialog>;
}
