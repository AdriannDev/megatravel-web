"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import type { BoardRow } from "../../../lib/content/board";
import { formatMtpe } from "../../../lib/content/mtpe";
import { CascadeCounts } from "../programas/_programas/delete";
import { assignPromotionAction, deleteDeparturesAction, previewDeleteDeparturesAction, retireDeparturesAction, updateQuotasAction } from "../salidas/actions";
import { control, errors, modal, reasons, secondary } from "./edicion";

export const batchActions = ["Asignar cupo", "Aplicar promoción", "Quitar promoción", "Retirar", "Eliminar"] as const;
export type BatchAction = typeof batchActions[number];

export function BatchDialog({ action, rows, currentRows, promotions, close }: {
  action: BatchAction; rows: BoardRow[]; currentRows: BoardRow[]; promotions: [string, string][]; close: (saved: boolean) => void;
}) {
  const router = useRouter(), title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition(), [refreshing, refresh] = useTransition();
  const [stale, setStale] = useState(false);
  const [message, setMessage] = useState("");
  const [value, setValue] = useState(""), [detail, setDetail] = useState("");
  const [lastSeats, setLastSeats] = useState("");
  const deleting = action === "Eliminar", retiring = action === "Retirar", quota = value ? Number(value) : null;
  const current = new Map(currentRows.map((row) => [row.id, row]));
  const targets = useMemo(() => (stale ? currentRows.filter(({ id }) => rows.some((row) => row.id === id)) : rows)
    .map(({ id, version }) => ({ id, version })), [rows, currentRows, stale]);
  const missing = targets.length !== rows.length, busy = pending || refreshing;
  type Preview = Awaited<ReturnType<typeof previewDeleteDeparturesAction>>;
  const [preview, setPreview] = useState<{ targets: typeof targets; result: Preview | null }>();
  const result = preview?.targets === targets ? preview.result : undefined;
  const confirmation = result && "counts" in result ? result : undefined;

  useLayoutEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (!deleting || refreshing || missing) return;
    let active = true;
    void previewDeleteDeparturesAction(targets).catch(() => null).then((result) => {
      if (!active) return;
      if (!stale && result && "error" in result && result.error === "conflict") {
        setMessage(errors.conflict); setStale(true); refresh(() => router.refresh());
      } else setPreview({ targets, result });
    });
    return () => { active = false; };
  }, [deleting, missing, refreshing, stale, targets, router, refresh]);

  function reload() { setStale(true); setPreview(undefined); refresh(() => router.refresh()); }

  function submit(form: HTMLFormElement) {
    if (busy || missing || message === errors.connection || (deleting && !confirmation)) return;
    const reason = value === "Otro" ? detail.trim() : value;
    if (retiring && !reason) {
      setMessage(value === "Otro" ? "Escribe el motivo de la retirada" : "Completa este campo");
      form.querySelector<HTMLElement>(value === "Otro" ? "input" : "select")?.focus();
      return;
    }
    if (!form.reportValidity()) return;
    if (action === "Asignar cupo" && !detail.trim()) {
      setMessage("Escribe el motivo del cambio de cupo");
      form.querySelector<HTMLInputElement>("[name='quotaReason']")?.focus();
      return;
    }
    start(async () => {
      try {
        const response = confirmation ? await deleteDeparturesAction(targets, confirmation)
          : retiring ? await retireDeparturesAction(targets, reason)
          : action === "Asignar cupo" ? await updateQuotasAction(targets, quota, detail.trim(), quota === 0 || !lastSeats ? undefined : lastSeats === "sí")
          : await assignPromotionAction(targets, action === "Quitar promoción" ? null : value);
        if ("error" in response) {
          setMessage(errors[response.error]);
          if (response.error === "conflict") reload();
        } else { dialog.current?.close(); close(true); router.refresh(); }
      } catch { setMessage(errors.connection); }
    });
  }

  const error = message || (result === null ? "No se pudo cargar esta sección" : result && "error" in result ? errors[result.error] : "");
  return <dialog ref={dialog} className={modal} aria-labelledby={title}
    onCancel={(event) => { if (pending) event.preventDefault(); }} onClose={() => close(false)}>
    <form className="grid gap-2" noValidate onSubmit={(event) => { event.preventDefault(); submit(event.currentTarget); }}>
      <h2 id={title} className="text-xl font-semibold">{retiring ? "Retirar salidas" : action}</h2>
      <p>{rows.length} salidas seleccionadas</p>
      {(retiring || stale) && <ul className="grid gap-2">{rows.map((original) => {
        const row = stale ? current.get(original.id) : original;
        return <li key={original.id}>{formatMtpe(original.program.mtpeCode)} · {row?.date ?? original.date}
          {stale && (row ? ` · Versión ${row.version} · ${row.state} · Cupo: ${row.quota} · Últimas plazas: ${row.quota !== 0 && row.lastSeats ? "Sí" : "No"} · Promoción: ${row.promotion?.label ?? "—"} · Precio desde: ${row.priceDouble} · Precio anterior: ${row.pricePrevious ?? "—"} · Retiro: ${row.retirementDate}`
            : " · La salida ya no está disponible")}
        </li>;
      })}</ul>}
      {action === "Asignar cupo" && <>
        <label className="grid gap-2">Cupo<input className={control} type="number" min="0" max="9999" required value={value} onChange={(event) => setValue(event.target.value)} /></label>
        <label className="grid gap-2">Motivo del cambio de cupo
          <input className={control} name="quotaReason" required maxLength={380} value={detail}
            onChange={(event) => { setDetail(event.target.value); setMessage(""); }} />
        </label>
        <label className="grid gap-2">Últimas plazas
          <select className={control} disabled={quota === 0 || busy} value={quota === 0 ? "" : lastSeats} onChange={(event) => setLastSeats(event.target.value)}>
          <option value="">Sin cambios</option><option value="sí">Sí</option><option value="no">No</option>
        </select></label>
        {quota === 0 && <p>Últimas plazas requiere un cupo mayor que cero</p>}
      </>}
      {(retiring || action === "Aplicar promoción") && <label className="grid min-w-0 gap-2">
        {retiring ? "Motivo de retirada" : "Promoción"}
        <select className={control} required value={value} aria-describedby={error ? `${title}-error` : undefined} onChange={(event) => { setValue(event.target.value); setMessage(""); }}>
          <option value="">{retiring ? "Elige un motivo" : "Elige una promoción"}</option>
          {(retiring ? reasons.map((reason) => [reason, reason]) : promotions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>}
      {retiring && value === "Otro" && <label className="grid gap-2">Describe el motivo<input className={control} required
        value={detail} aria-describedby={error ? `${title}-error` : undefined} onChange={(event) => { setDetail(event.target.value); setMessage(""); }} /></label>}
      {deleting && <p>Esta eliminación es permanente</p>}
      {confirmation && <CascadeCounts counts={confirmation.counts} />}
      {error && <p id={`${title}-error`} role="alert" className="text-cms-danger">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} disabled={pending} onClick={() => dialog.current?.close()}>Cancelar</button>
        {deleting && result !== undefined && !confirmation && !missing && <button type="button" className={secondary} disabled={busy} onClick={reload}>Reintentar</button>}
        <button type="submit" className={`${control} ${retiring || deleting ? "bg-cms-danger text-cms-on-danger" : "bg-cms-primary text-cms-on-primary"}`}
          disabled={busy || missing || message === errors.connection || (deleting && !confirmation)}>
          {pending ? "Guardando…" : retiring ? "Confirmar retirada" : deleting ? "Eliminar" : "Confirmar"}</button>
        {deleting && result === undefined && !missing && <span role="status">Cargando</span>}
      </div>
    </form>
  </dialog>;
}
