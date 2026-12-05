"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { parseMtpe } from "../../../../lib/content/mtpe";
import { cloneProgramAction, createProgram } from "../actions";

const DUPLICATE_CODE = "El código MTPE ya existe. Introduce otro código";
const connectionError = "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar";
const maxDuration = 2147483647;
const fields = [
  { name: "mtpeCode", label: "Código MTPE" }, { name: "title", label: "Título" },
  { name: "days", label: "Días", min: 1 }, { name: "nights", label: "Noches", min: 0 },
] as const;
const control = "min-h-11 min-w-11 rounded-lg px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";

export async function submitProgram(data: FormData, openEditor: (href: string) => void, cloneId?: string) {
  const code = String(data.get("mtpeCode") ?? "");
  const mtpeCode = parseMtpe(code);
  if (mtpeCode === null) return { field: "mtpeCode", message: code.trim() ? "Introduce un código MTPE válido" : "Completa este campo" };
  const title = String(data.get("title") ?? "").trim();
  if (!cloneId) {
    if (!title) return { field: "title", message: "Completa este campo" };
    for (const { name, min } of fields.filter((field) => "min" in field)) {
      const value = data.get(name);
      const number = Number(value);
      if (!value || !Number.isInteger(number) || number < min || number > maxDuration) {
        return { field: name, message: value ? "Revisa los campos indicados antes de guardar" : "Completa este campo" };
      }
    }
  }
  const result = await (cloneId ? cloneProgramAction(cloneId, mtpeCode)
    : createProgram({ mtpeCode, title, days: Number(data.get("days")), nights: Number(data.get("nights")) }))
    .catch(() => ({ error: "connection" } as const));
  if ("id" in result) { openEditor(`/admin/programas/${result.id}`); return null; }
  if (result.error === "DUPLICATE_CODE") return { field: "mtpeCode", message: DUPLICATE_CODE };
  if (result.error === "connection") return { message: connectionError };
  return { message: result.error === "forbidden" ? "Tu rol no permite realizar esta acción" : "Revisa los campos indicados antes de guardar" };
}

export default function NewProgram({ returnHref, cloneId }: { returnHref: string; cloneId?: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<Awaited<ReturnType<typeof submitProgram>>>(null);
  const [pending, startTransition] = useTransition();
  const uncertain = error?.message === connectionError;
  useEffect(() => { if (!cloneId && !dialog.current?.open) dialog.current?.showModal(); }, [cloneId]);
  useEffect(() => {
    if (error?.field) document.getElementById(`alta-${error.field}`)?.focus();
  }, [error]);

  function cancel() {
    dialog.current?.close();
    if (cloneId) return setError(null);
    if (document.activeElement === document.body) document.getElementById("nuevo-programa")?.focus();
    router.replace(returnHref, { scroll: false });
  }

  const form = (
    <dialog ref={dialog} aria-labelledby="titulo-alta" onCancel={(event) => { event.preventDefault(); if (!pending) cancel(); }}
      className="[&:not(:modal)]:static m-auto max-h-full w-full max-w-md overflow-y-auto rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink">
      <h2 id="titulo-alta" className="text-xl font-semibold">{cloneId ? "Clonar programa" : "Nuevo programa"}</h2>
      <form noValidate className="mt-4 grid gap-4" onSubmit={(event) => {
        event.preventDefault();
        if (pending || uncertain) return;
        const data = new FormData(event.currentTarget);
        setError(null);
        startTransition(async () => {
          setError(await submitProgram(data, (href) => {
            dialog.current?.close();
            router.replace(href);
          }, cloneId));
        });
      }}>
        {(cloneId ? fields.slice(0, 1) : fields).map(({ name, label, ...range }) => (
          <div key={name} className="grid gap-2">
            <label htmlFor={`alta-${name}`}>{label}</label>
            <input id={`alta-${name}`} name={name} required type={"min" in range ? "number" : "text"} {...range}
              max={"min" in range ? maxDuration : undefined} aria-invalid={error?.field === name || undefined}
              aria-describedby={error?.field === name ? "error-alta" : undefined}
              className={`${control} w-full border border-cms-border`} />
            {error?.field === name && <p id="error-alta" role="alert" className="text-sm text-cms-danger">{error.message}</p>}
          </div>
        ))}
        {error && !error.field && <p role="alert" className="text-sm text-cms-danger">{error.message}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} className={`${control} border border-cms-border`} onClick={cancel}>Cancelar</button>
          {uncertain && <button type="button" disabled={pending} className={`${control} bg-cms-surface text-cms-ink`} onClick={() => {
            if (cloneId) return router.push(returnHref);
            dialog.current?.close();
            dialog.current?.show();
            document.getElementById("titulo-programas")?.focus();
            startTransition(() => router.refresh());
            setError(null);
          }}>Ver datos actuales</button>}
          <button disabled={pending || uncertain} className={`${control} bg-cms-primary text-cms-on-primary`}>{pending ? "Guardando…" : cloneId ? "Clonar" : "Guardar borrador"}</button>
        </div>
      </form>
    </dialog>
  );
  return cloneId ? <><button type="button" className={`${control} border border-cms-border`}
    onClick={() => dialog.current?.showModal()}>Clonar</button>{form}</> : form;
}
