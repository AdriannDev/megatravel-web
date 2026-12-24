"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { getContentSettings } from "@/lib/content/settings";
import { normalizeWhatsApp } from "../../../../lib/content/format";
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
const conflict = "Otra persona guardó cambios. Recarga la versión actual para revisar tu entrada.";
const phoneErrors = {
  whatsapp_country_code: "Incluye el código de país",
  whatsapp_link: "Pega un enlace HTTPS de api.whatsapp.com, wa.me o web.whatsapp.com",
  whatsapp_number: "Escribe un número internacional de 10 a 15 dígitos con código de país",
};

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
  const [saved, setSaved] = useState({ version: values.version, whatsapp: values.whatsapp });
  const [draft, setDraft] = useState<string | null>(null);
  const [conflictVersion, setConflictVersion] = useState<number | null>(null);
  const [phoneError, setPhoneError] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const phoneInput = useRef<HTMLInputElement>(null);
  const current = values.version >= saved.version ? values : saved;
  const whatsapp = draft ?? current.whatsapp;
  const edited = whatsapp !== current.whatsapp;
  const phone = normalizeWhatsApp(whatsapp);
  const problem = phone.error ? phoneErrors[phone.error] : phoneError;
  const hasConflict = conflictVersion === values.version;
  const reviewPhone = conflictVersion !== null && !hasConflict && edited;

  return <form className="rounded-2xl border border-mt-border bg-white p-6" onSubmit={event => {
    event.preventDefault();
    if (pending || hasConflict) return;
    const updatedWhatsApp = edited ? phone.digits : current.whatsapp;
    if (updatedWhatsApp === undefined) {
      phoneInput.current?.focus();
      return;
    }
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const notes = Object.fromEntries(groups.map(([key]) => [key, data.getAll(key).map(line => String(line).trim()).filter(Boolean)]));
    setError("");
    setPhoneError("");
    start(async () => {
      const result = await updateContentSettingsAction({
        version: current.version, ...(edited && { whatsapp }), contactLabel: text("contactLabel") || null,
        generalTermsUrl: text("generalTermsUrl") || null, legalNotice: text("legalNotice"), ...notes,
      }).catch(() => null);
      if (!result) setError("No pudimos confirmar el guardado. Comprueba la configuración antes de reintentar.");
      else if ("error" in result) {
        switch (result.error) {
          case "conflict": setConflictVersion(values.version); break;
          case "forbidden": setError(errors.forbidden); break;
          case "whatsapp_country_code":
          case "whatsapp_link":
          case "whatsapp_number":
            setPhoneError(phoneErrors[result.error]);
            phoneInput.current?.focus();
            break;
          default: setError("Revisa los demás campos de configuración. La URL de términos generales debe usar HTTPS.");
        }
      } else {
        setSaved({ version: result.version, whatsapp: updatedWhatsApp });
        setDraft(null);
        setConflictVersion(null);
        toast("Configuración guardada");
        router.refresh();
      }
    });
  }}>
    <fieldset key={values.version} disabled={pending} className="grid gap-5">
      <div>
        <h2 className="mb-3 text-sm font-bold text-mt-ink">Configuración General</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label htmlFor="commercial-whatsapp" className={label}>WhatsApp comercial</label>
            <input id="commercial-whatsapp" ref={phoneInput} type="text" className={`${field} mt-1.5 aria-invalid:border-rose-700`}
              name="whatsapp" value={whatsapp} aria-invalid={!!problem} aria-describedby="phone-help phone-status"
              onChange={event => { setDraft(event.target.value); setPhoneError(""); }} />
            <p id="phone-help" className="mt-1.5 text-xs text-mt-secondary">
              Pega un número con código de país o un enlace de WhatsApp. La web usará el mensaje del programa.
            </p>
            <p id="phone-status" role="status" className={`text-xs [&:not(:empty)]:mt-1.5 ${problem ? "text-rose-800" : "text-mt-secondary"}`}>
              {problem || (edited && (phone.digits ? <>Se guardará <strong>{phone.digits}</strong></> : "Se borrará el WhatsApp comercial"))}
            </p>
            {reviewPhone && <p role="status" className="mt-1.5 text-xs text-mt-secondary">
              Revisa el WhatsApp pendiente. Valor de la versión actual {values.whatsapp || "sin número"}.
            </p>}
          </div>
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
      <label className={label}>Aviso legal global (predeterminado para las condiciones del programa)
        <textarea rows={2} className={field} name="legalNotice" defaultValue={values.legalNotice} />
      </label>
    </fieldset>
    <div className="mt-5 flex items-center justify-end gap-3 border-t border-mt-border pt-3">
      {(hasConflict || error) && <p role="alert" className="mr-auto text-sm text-rose-800">{hasConflict ? conflict : error}</p>}
      {hasConflict && <button type="button" className={buttonSecondary} disabled={pending} onClick={() => start(() => router.refresh())}>Recargar versión actual</button>}
      <button type="submit" className={buttonPrimary} disabled={pending || hasConflict}>
        <Save className="size-4" aria-hidden="true" /><span role="status">{pending ? "Guardando…" : "Guardar configuración"}</span>
      </button>
    </div>
  </form>;
}
