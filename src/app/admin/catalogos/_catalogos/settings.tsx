"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonPrimary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { updateContentSettingsAction } from "../actions";
import { errors } from "./editor";

const noteFields = [["defaultConditions", "Condiciones globales"], ["defaultHotelNotes", "Notas de hoteles"],
  ["defaultRateNotes", "Notas de tarifas"], ["defaultSupplementNotes", "Notas de suplementos"]] as const;
type Fields = { contactLabel: string | null; legalNotice: string; generalTermsUrl: string | null } & Record<(typeof noteFields)[number][0], string[]>;
const label = "grid gap-1 text-xs font-bold text-mt-secondary";
const card = "space-y-4 rounded-2xl border border-mt-border bg-white p-4 sm:p-5";

/** Configuración (C12): stays in Catálogos with the new look until spec 008, without «Vigencia de cupos». */
export default function SettingsEditor({ values, canWrite }: { values: Fields; canWrite: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  if (!canWrite) return <dl className={`${card} grid gap-4 sm:grid-cols-2`}>
    {([["Etiqueta de contacto", values.contactLabel], ["URL de términos generales", values.generalTermsUrl], ["Aviso legal global", values.legalNotice],
      ...noteFields.map(([key, text]) => [text, values[key].join("\n")])] as [string, string | null][]).map(([text, value]) =>
      <div key={text}><dt className="text-xs font-bold text-mt-secondary">{text}</dt>
        <dd className="mt-1 text-sm whitespace-pre-wrap wrap-anywhere text-mt-ink">{value || "Sin datos"}</dd></div>)}
  </dl>;

  return <form className={card} onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const notes = Object.fromEntries(noteFields.map(([key]) => [key, text(key).split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean)]));
    setError("");
    start(async () => {
      const result = await updateContentSettingsAction({ contactLabel: text("contactLabel") || null, legalNotice: text("legalNotice"),
        generalTermsUrl: text("generalTermsUrl") || null, ...notes }).catch(() => null);
      if (!result) setError("No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar.");
      else if ("error" in result) {
        setError(errors[result.error] ?? errors.validation);
        if (result.error === "forbidden") router.refresh();
      } else {
        toast("Configuración guardada");
        router.refresh();
      }
    });
  }}>
    <div>
      <h2 className="text-sm font-bold text-mt-ink">Configuración general</h2>
      <p className="mt-0.5 text-xs text-mt-muted">Textos globales que usan la web pública y el editor de programas.</p>
    </div>
    <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-2">
      <label className={label}>Etiqueta de contacto<input name="contactLabel" maxLength={160} className={field} defaultValue={values.contactLabel ?? ""} /></label>
      <label className={label}>URL de términos generales<input type="url" name="generalTermsUrl" className={field} placeholder="https://" defaultValue={values.generalTermsUrl ?? ""} /></label>
      <label className={`${label} sm:col-span-2`}>Aviso legal global<textarea name="legalNotice" className={field} defaultValue={values.legalNotice} rows={4} /></label>
      {noteFields.map(([key, text]) => <label key={key} className={label}>{text} <span className="font-normal text-mt-muted">(una entrada por línea)</span>
        <textarea name={key} className={field} defaultValue={values[key].join("\n")} rows={4} />
      </label>)}
    </fieldset>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
    <button className={buttonPrimary} type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</button>
  </form>;
}
