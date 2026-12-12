"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateContentSettingsAction } from "../actions";
import { CatalogAlert } from "./editor";

const noteFields = [["defaultConditions", "Condiciones globales"], ["defaultHotelNotes", "Notas de hoteles"],
  ["defaultRateNotes", "Notas de tarifas"], ["defaultSupplementNotes", "Notas de suplementos"]] as const;
type Fields = { contactLabel: string | null; legalNotice: string; generalTermsUrl: string | null } & Record<(typeof noteFields)[number][0], string[]>;
const control = "min-h-11 min-w-11 rounded-lg border border-cms-border px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";
const input = `${control} w-full bg-cms-surface`;

export default function SettingsEditor({ values, canWrite }: { values: Fields; canWrite: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<{ code?: "validation" | "conflict" | "forbidden"; message?: string; saved?: boolean }>();
  if (!canWrite) return <dl className="grid gap-4 rounded-lg border border-cms-border bg-cms-surface p-4">
    <div><dt className="font-semibold">Etiqueta de contacto</dt><dd>{values.contactLabel || "Sin datos"}</dd></div>
    <div><dt className="font-semibold">Aviso legal global</dt><dd className="whitespace-pre-wrap wrap-anywhere">{values.legalNotice || "Sin datos"}</dd></div>
    <div><dt className="font-semibold">URL de términos generales</dt><dd className="wrap-anywhere">{values.generalTermsUrl || "Sin datos"}</dd></div>
    {noteFields.map(([key, label]) => <div key={key}><dt className="font-semibold">{label}</dt>
      <dd className="whitespace-pre-wrap wrap-anywhere">{values[key].join("\n") || "Sin datos"}</dd></div>)}
  </dl>;

  return <form className="rounded-lg border border-cms-border bg-cms-surface p-4" onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const notes = Object.fromEntries(noteFields.map(([key]) => [key, text(key).split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean)]));
    start(async () => {
      const result = await updateContentSettingsAction({ contactLabel: text("contactLabel") || null, legalNotice: text("legalNotice"),
        generalTermsUrl: text("generalTermsUrl") || null, ...notes }).catch(() => null);
      if (!result) setFeedback({ message: "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar" });
      else if ("error" in result) {
        setFeedback({ code: result.error });
        if (result.error === "forbidden") router.refresh();
      } else {
        setFeedback({ saved: true });
        router.refresh();
      }
    });
  }}>
    <fieldset disabled={pending} className="grid gap-4">
      <label className="grid gap-2">Etiqueta de contacto<input name="contactLabel" className={input} defaultValue={values.contactLabel ?? ""} /></label>
      <label className="grid gap-2">Aviso legal global<textarea name="legalNotice" className={input} defaultValue={values.legalNotice} rows={4} /></label>
      <label className="grid gap-2">URL de términos generales<input type="url" name="generalTermsUrl" className={input} defaultValue={values.generalTermsUrl ?? ""} /></label>
      {noteFields.map(([key, label]) => <label key={key} className="grid gap-2">{label} (una entrada por línea)
        <textarea name={key} className={input} defaultValue={values[key].join("\n")} rows={4} />
      </label>)}
      {feedback && <CatalogAlert code={feedback.code} message={feedback.message} />}
      <button className={`${control} justify-self-start bg-cms-primary text-cms-on-primary`} type="submit">{pending ? "Guardando…" : "Guardar cambios"}</button>
      {feedback?.saved && <p role="status" className="text-cms-success">Cambios guardados</p>}
    </fieldset>
  </form>;
}
