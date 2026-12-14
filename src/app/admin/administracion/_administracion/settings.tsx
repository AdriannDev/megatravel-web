"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { getContentSettings } from "@/lib/content/settings";
import { buttonPrimary, buttonSecondary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { errors } from "../../catalogos/_catalogos/editor";
import { updateContentSettingsAction } from "../../catalogos/actions";

const groups = [
  ["defaultConditions", "Plantilla Global · Condiciones del Programa (se precarga en todos los MTPE)", "condición"],
  ["defaultHotelNotes", "Plantilla «Ten en cuenta» (Hoteles)", "nota de hoteles"],
  ["defaultRateNotes", "Plantilla «Ten en cuenta» (Tarifas)", "nota de tarifas"],
  ["defaultSupplementNotes", "Plantilla «Ten en cuenta» (Suplementos)", "nota de suplementos"],
] as const;
type Group = (typeof groups)[number];
type Values = Pick<Awaited<ReturnType<typeof getContentSettings>>,
  Group[0] | "version" | "contactLabel" | "whatsapp" | "generalTermsUrl" | "legalNotice">;
const label = "grid content-start gap-1.5 text-xs font-bold text-mt-secondary";
const conflict = "Otra persona guardó cambios. Recarga la versión actual antes de volver a editar.";

function TemplateRows({ group: [name, title, noun], lines }: { group: Group; lines: string[] }) {
  const [rows, setRows] = useState(() => lines.map((value, id) => ({ value, id })));
  const next = useRef(lines.length);
  const focus = useRef<number | null>(null);
  const conditions = name === "defaultConditions";
  return <fieldset className={conditions ? "col-span-full" : ""}>
    <legend className={conditions ? "text-sm font-bold text-mt-ink" : label}>{title}</legend>
    {conditions && <p className="text-xs text-mt-secondary">Una condición por línea.</p>}
    <div className="mt-2 grid gap-2">
      {rows.map(({ value, id }, index) => <div key={id} className="flex items-center gap-1">
        <input name={name} aria-label={`${noun} ${index + 1}`} className={field} defaultValue={value}
          ref={input => {
            if (input && focus.current === id) {
              input.focus();
              focus.current = null;
            }
          }} />
        <button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-rose-700 hover:bg-rose-50"
          aria-label={`Eliminar ${noun} ${index + 1}`} onClick={() => setRows(rows.filter(row => row.id !== id))}>
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>)}
    </div>
    <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-xs font-bold text-mt-blue hover:underline"
      onClick={() => {
        const id = next.current++;
        focus.current = id;
        setRows([...rows, { value: "", id }]);
      }}><Plus className="size-4" aria-hidden="true" />Añadir {noun}</button>
  </fieldset>;
}

export function SettingsEditor({ values }: { values: Values }) {
  const router = useRouter();
  const { toast } = useToast();
  const [version, setVersion] = useState(values.version);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  return <form className="rounded-2xl border border-mt-border bg-white p-6" onSubmit={event => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const notes = Object.fromEntries(groups.map(([key]) => [key, data.getAll(key).map(line => String(line).trim()).filter(Boolean)]));
    setError("");
    start(async () => {
      const result = await updateContentSettingsAction({
        version, whatsapp: text("whatsapp"), contactLabel: text("contactLabel") || null,
        generalTermsUrl: text("generalTermsUrl") || null, legalNotice: text("legalNotice"), ...notes,
      }).catch(() => null);
      if (!result) setError("No pudimos confirmar el guardado. Comprueba la configuración antes de reintentar.");
      else if ("error" in result) {
        if (result.error === "conflict") setError(conflict);
        else if (result.error === "forbidden") setError(errors.forbidden);
        else setError("Revisa el número internacional de WhatsApp y la URL de términos generales (https).");
      } else {
        setVersion(result.version);
        toast("Configuración guardada");
        router.refresh();
      }
    });
  }}>
    <fieldset disabled={pending} className="grid gap-5">
      <div>
        <h2 className="mb-3 text-sm font-bold text-mt-ink">Configuración General</h2>
        <div className="grid grid-cols-3 gap-4">
          <label className={label}>WhatsApp comercial
            <input type="tel" className={field} name="whatsapp" defaultValue={values.whatsapp} aria-describedby="phone-help" />
            <span id="phone-help" className="font-normal">Número internacional con código de país (7 a 15 dígitos).</span>
          </label>
          <label className={label}>Etiqueta de contacto
            <input className={field} name="contactLabel" defaultValue={values.contactLabel ?? ""} />
          </label>
          <label className={label}>URL de términos generales
            <input type="url" pattern="https://.+" className={field} name="generalTermsUrl" defaultValue={values.generalTermsUrl ?? ""} />
          </label>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 border-t border-mt-border pt-4">
        {groups.map(group => <TemplateRows group={group} key={group[0]} lines={values[group[0]]} />)}
      </div>
      <label className={label}>Aviso legal global (franja naranja del pie)
        <textarea rows={2} className={field} name="legalNotice" defaultValue={values.legalNotice} />
      </label>
    </fieldset>
    <div className="mt-5 flex items-center justify-end gap-3 border-t border-mt-border pt-3">
      {error && <p role="alert" className="mr-auto text-sm text-rose-800">{error}</p>}
      {error === conflict && <button type="button" className={buttonSecondary} onClick={() => window.location.reload()}>Recargar versión actual</button>}
      <button type="submit" className={buttonPrimary} disabled={pending || error === conflict}>
        <Save className="size-4" aria-hidden="true" /><span role="status">{pending ? "Guardando…" : "Guardar configuración"}</span>
      </button>
    </div>
  </form>;
}
