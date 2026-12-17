"use client";

import { Calendar, Edit3, Plus, Tag, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { formatShortDate } from "../../../../lib/content/format";
import type { listPromotions } from "../../../../lib/content/promotions";
import { isReservedPromotion } from "../../../../lib/content/public-catalog-params";
import { confirmDelete, previewDelete } from "../../programas/actions";
import { AdminDialog } from "../../_ui/dialog";
import { ConfirmDelete } from "../../_ui/confirm-delete";
import { buttonPrimary, buttonSecondary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { upsertPromotion } from "../actions";

type Promotion = Awaited<ReturnType<typeof listPromotions>>[number];

const designs = {
  generica: "Genérica", fiestas_patrias: "Fiestas Patrias", semana_santa: "Semana Santa",
  crucero_mega: "Crucero Mega", ano_nuevo: "Año Nuevo", san_valentin: "San Valentín",
} satisfies Record<Promotion["design"], string>;
const styles = {
  estandar: "Normal", flash_sale: "Flash Sale", triple_incentivo: "Triple Incentivo",
} satisfies Record<Exclude<Promotion["style"], "cinta">, string>;
const writeFailure = "No pudimos confirmar el cambio. Revisa los datos actuales antes de reintentar.";
const errors: Record<string, string> = {
  conflict: "Los datos cambiaron. Se cargó la versión actual.",
  forbidden: "Tu rol no permite realizar esta acción.",
  validation: "Revisa los campos indicados antes de guardar.",
};
const label = "grid gap-1 text-xs font-bold text-mt-secondary";

/** Prototype `promotionDates`. */
export function promotionDates({ startsOn, endsOn }: Pick<Promotion, "startsOn" | "endsOn">) {
  if (startsOn && endsOn) return `${formatShortDate(startsOn)} al ${formatShortDate(endsOn)}`;
  if (startsOn) return `Desde ${formatShortDate(startsOn)}`;
  if (endsOn) return `Hasta ${formatShortDate(endsOn)}`;
  return "Sin vigencia definida";
}

/** White or ink text over the promotion color, whichever reaches AA (UX7). */
export function labelInk(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) >= 4.5 ? "#ffffff" : "#0f172a";
}

function PromotionForm({ item, pending, error, onSubmit, onClose }: {
  item: Promotion | null; pending: boolean; error: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void;
}) {
  const [text, setText] = useState(item?.label ?? "");
  const [color, setColor] = useState(item?.color ?? "#c2410c");
  const [startsOn, setStartsOn] = useState(item?.startsOn ?? "");
  return <AdminDialog title={item ? "Editar promoción" : "Nueva promoción"} description="Las fechas son opcionales y se pueden añadir más adelante."
    onClose={onClose} busy={pending} footer={<>
      <button type="button" className={buttonSecondary} disabled={pending} onClick={onClose}>Cancelar</button>
      <button type="submit" form="promotion-form" className={buttonPrimary} disabled={pending}>{pending ? "Guardando…" : item ? "Guardar" : "Crear"}</button>
    </>}>
    <form id="promotion-form" onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2"
      onInput={(event) => {
        const input = event.target;
        if (input instanceof HTMLInputElement && input.name === "label") input.setCustomValidity(isReservedPromotion(input.value) ? "«Nuevo» y «Activas» son etiquetas reservadas." : "");
      }}>
      <label className={label}>Nombre interno
        <input data-initial-focus name="name" required pattern=".*\S.*" maxLength={120} className={field} placeholder="Ej. Cyber Travel 2027" defaultValue={item?.name} /></label>
      <label className={label}>Etiqueta pública
        <input name="label" required pattern=".*\S.*" maxLength={40} className={`${field} uppercase`} placeholder="Ej. CYBER" value={text} onChange={(event) => setText(event.currentTarget.value)} /></label>
      <label className={label}>Desde
        <input name="startsOn" type="date" max="9999-12-31" className={field} value={startsOn} onChange={(event) => setStartsOn(event.currentTarget.value)} /></label>
      <label className={label}>Hasta
        <input name="endsOn" type="date" max="9999-12-31" min={startsOn || undefined} className={field} defaultValue={item?.endsOn ?? ""} /></label>
      <label className={label}>Diseño de etiqueta
        <select name="design" className={field} defaultValue={item?.design ?? "generica"}>
          {Object.entries(designs).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>
      <label className={label}>Estilo de tarjeta
        <select name="style" className={field} defaultValue={item?.style === "cinta" ? "estandar" : item?.style ?? "estandar"}>
          {Object.entries(styles).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select></label>
      <label className={label}>Color de etiqueta
        <input name="color" type="color" className="h-11 w-full cursor-pointer rounded-xl border border-mt-border-strong bg-white p-1" value={color} onChange={(event) => setColor(event.currentTarget.value)} /></label>
      <label className={label}>Vista previa
        <output className="inline-flex min-h-11 items-center">
          <span className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-extrabold uppercase wrap-anywhere" style={{ backgroundColor: color, color: labelInk(color) }}>
            <Tag className="size-3 shrink-0" aria-hidden="true" />{text.trim() || "Etiqueta pública"}
          </span>
        </output>
      </label>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 sm:col-span-2">{error}</p>}
    </form>
  </AdminDialog>;
}

export default function PromotionEditor({ items, canWrite, canDelete }: { items: Promotion[]; canWrite: boolean; canDelete: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState<Promotion | null>();
  const [deleting, setDeleting] = useState<Promotion>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function close() {
    setEditing(undefined);
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || editing === undefined) return;
    const form = new FormData(event.currentTarget);
    const data = {
      name: String(form.get("name") ?? "").trim(), label: String(form.get("label") ?? "").trim(),
      color: form.get("color"), style: form.get("style"), design: form.get("design"), startsOn: form.get("startsOn") || null, endsOn: form.get("endsOn") || null,
    };
    setError("");
    startTransition(async () => {
      const result = await upsertPromotion(editing?.id ?? null, data, editing?.version).catch(() => null);
      if (!result) setError(writeFailure);
      else if ("error" in result) {
        if (result.error === "conflict") {
          toast(errors.conflict, "warning");
          close();
          router.refresh();
        } else setError(errors[result.error] ?? writeFailure);
      } else {
        toast(editing ? "Promoción guardada" : "Promoción creada");
        close();
        router.refresh();
      }
    });
  }

  return <>
    {canWrite && <div className="flex justify-end">
      <button type="button" className={buttonPrimary} onClick={() => { setError(""); setEditing(null); }}>
        <Plus className="size-4" aria-hidden="true" />Nueva promoción</button>
    </div>}
    {!items.length ? <p className="rounded-xl border border-dashed border-mt-border-strong bg-white px-4 py-6 text-center text-sm text-mt-muted">Aún no hay promociones.</p>
      : <ul aria-label="Promociones" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => <li key={item.id} className="flex items-center justify-between gap-4 rounded-2xl border border-mt-border bg-white p-5">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-extrabold uppercase" style={{ backgroundColor: item.color, color: labelInk(item.color) }}>
                <Tag className="size-3" aria-hidden="true" />{item.label}</span>
              <h2 className="text-sm font-bold wrap-anywhere text-mt-ink">{item.name}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mt-muted">
              <span className="inline-flex items-center gap-1"><Calendar className="size-3.5" aria-hidden="true" />{promotionDates(item)}</span>
              <span>Estilo: {styles[item.style === "cinta" ? "estandar" : item.style]}</span>
              <span className="font-bold text-mt-blue">{item.linkedDepartures === 1 ? "1 salida vinculada" : `${item.linkedDepartures} salidas vinculadas`}</span>
            </div>
          </div>
          {(canWrite || canDelete) && <div className="flex shrink-0 items-center gap-1">
            {canWrite && <button type="button" aria-label={`Editar ${item.name}`} onClick={() => { setError(""); setEditing(item); }}
              className="grid size-11 place-items-center rounded-lg text-mt-blue hover:bg-mt-blue-soft"><Edit3 className="size-4" aria-hidden="true" /></button>}
            {canDelete && <button type="button" aria-label={`Eliminar ${item.name}`} onClick={() => setDeleting(item)}
              className="grid size-11 place-items-center rounded-lg text-rose-700 hover:bg-rose-50"><Trash2 className="size-4" aria-hidden="true" /></button>}
          </div>}
        </li>)}
      </ul>}
    {canWrite && editing !== undefined && <PromotionForm key={editing?.id ?? "new"} item={editing} pending={pending} error={error} onSubmit={submit} onClose={close} />}
    {canDelete && deleting && <ConfirmDelete title={`Eliminar ${deleting.name}`}
      description={deleting.linkedDepartures ? `Tiene ${deleting.linkedDepartures} salidas vinculadas: quita su asignación antes de eliminarla.` : "Esta eliminación es permanente."}
      preview={() => previewDelete("promotion", deleting.id)} confirm={(confirmation) => confirmDelete("promotion", deleting.id, confirmation)}
      onClose={() => setDeleting(undefined)} onDeleted={() => {
        setDeleting(undefined);
        toast("Promoción eliminada");
        document.getElementById("titulo-promociones")?.focus();
        router.refresh();
      }} />}
  </>;
}
