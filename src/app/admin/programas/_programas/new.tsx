"use client";

import { Copy, FileText, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { parseMtpe } from "../../../../lib/content/mtpe";
import { TitlePreview } from "../../_components/title-preview";
import { AdminDialog } from "../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { cloneProgramAction, createProgram, createProgramFromWordAction } from "../actions";
import WordDialog, { wordLabels, type WordSelection } from "../[id]/_editor/word-dialog";
import { departureSummary } from "../[id]/_editor/word-preview";

const DUPLICATE_CODE = "El código MTPE ya existe. Introduce otro código";
const connectionError = "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar";
const maxDuration = 2147483647;
const fields = [
  { name: "mtpeCode", label: "Código MTPE" }, { name: "title", label: "Título" },
  { name: "days", label: "Días", min: 1 }, { name: "nights", label: "Noches", min: 0 },
] as const;
/** Quiet card action (prototype «Word», «Clonar»), at 44 px. */
export const cardAction = "inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer";

export async function submitProgram(data: FormData, openEditor: (href: string, summary?: string) => void, cloneId?: string, word?: WordSelection) {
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
  const input = {
    mtpeCode, title, days: Number(data.get("days")), nights: Number(data.get("nights")),
    ...(data.has("destination") ? { destination: data.get("destination") || null } : {}),
    ...(data.has("flightLabel") ? { flightLabel: data.get("flightLabel") || null } : {}),
  };
  const result = await (cloneId ? cloneProgramAction(cloneId, mtpeCode)
    : word ? createProgramFromWordAction(input, word) : createProgram(input))
    .catch(() => ({ error: "connection" } as const));
  if ("id" in result) {
    const href = `/admin/programas/${result.id}`;
    const { departures } = result as typeof result & { departures?: Parameters<typeof departureSummary>[0] };
    if (departures) openEditor(href, departureSummary(departures));
    else openEditor(href);
    return null;
  }
  if (result.error === "DUPLICATE_CODE") return { field: "mtpeCode", message: DUPLICATE_CODE };
  if (result.error === "connection") return { message: connectionError };
  return { message: result.error === "forbidden" ? "Tu rol no permite realizar esta acción" : "Revisa los campos indicados antes de guardar" };
}

/** «Nuevo Programa» (no `cloneId`) or «Clonar»: a trigger plus the dialog that asks the MTPE code (spec 018, brechas C6). */
export default function NewProgram({ cloneId, programTitle, returnHref = "/admin/programas" }: {
  cloneId?: string; programTitle?: string; returnHref?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const [importing, setImporting] = useState(false);
  const [word, setWord] = useState<WordSelection>();
  const [missing, setMissing] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<Awaited<ReturnType<typeof submitProgram>>>(null);
  const [pending, startTransition] = useTransition();
  const uncertain = error?.message === connectionError;
  useEffect(() => {
    if (error?.field) document.getElementById(`alta-${error.field}`)?.focus();
  }, [error]);

  function close() {
    setOpen(false);
    setWord(undefined);
    setTitle("");
    setError(null);
  }

  function reviewWord() {
    const data = new FormData(form.current!);
    setMissing(fields.filter(({ name }) => !String(data.get(name) ?? "").trim()).map(({ label }) => label));
  }

  return (
    <>
      {cloneId
        ? <button type="button" aria-label={programTitle && `Clonar ${programTitle}`} className={`${cardAction} text-mt-secondary hover:bg-mt-blue-soft hover:text-mt-blue`} onClick={() => setOpen(true)}>
          <Copy className="size-3.5" aria-hidden="true" />Clonar</button>
        : <button type="button" id="nuevo-programa" className={buttonPrimary} onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden="true" />Nuevo Programa</button>}
      {open && (
        <AdminDialog title={cloneId ? "Clonar programa" : "Nuevo programa"} busy={pending} onClose={close}
          description={cloneId ? "La copia se crea como borrador con el código MTPE que indiques." : "Se crea como borrador; el código MTPE no se puede cambiar después."}
          footer={<>
            <button type="button" className={buttonSecondary} disabled={pending} onClick={close}>Cancelar</button>
            {uncertain && <button type="button" className={buttonSecondary} disabled={pending} onClick={() => {
              close();
              if (cloneId) return router.push(returnHref);
              startTransition(() => router.refresh());
            }}>Ver datos actuales</button>}
            <button type="submit" form={formId} className={buttonPrimary} disabled={pending || uncertain}>
              {pending ? "Guardando…" : cloneId ? "Clonar" : "Guardar borrador"}</button>
          </>}>
          <form id={formId} ref={form} noValidate className="grid grid-cols-2 items-start gap-4" onChange={() => { if (word) reviewWord(); }} onSubmit={(event) => {
            event.preventDefault();
            if (pending || uncertain) return;
            const data = new FormData(event.currentTarget);
            setError(null);
            startTransition(async () => {
              setError(await submitProgram(data, (href, summary) => {
                close();
                router.replace(href);
                if (summary) toast(summary);
              }, cloneId, word));
            });
          }}>
            {!cloneId && <button type="button" className={`${buttonSecondary} col-span-2 justify-self-start`} disabled={pending || uncertain}
              onClick={() => setImporting(true)}><FileText className="size-4" aria-hidden="true" />Importar Word</button>}
            {word && <div role="status" className="col-span-2 grid gap-1 rounded-xl bg-mt-blue-soft p-3 text-sm text-mt-ink">
              <strong>Cambios sin guardar</strong>
              <p>{(Object.keys(word) as (keyof WordSelection)[]).map((key) => wordLabels[key]).join(" · ")}</p>
              {!!missing.length && <p>Completa antes de guardar · {missing.join(", ")}</p>}
            </div>}
            {(cloneId ? fields.slice(0, 1) : fields).map(({ name, label, ...range }, index) => (
              <div key={name} className={`grid gap-1.5 ${"min" in range ? "" : "col-span-2"}`}>
                <label htmlFor={`alta-${name}`} className="text-xs font-bold text-mt-secondary">{label}</label>
                <input id={`alta-${name}`} name={name} required onChange={name === "title" ? (event) => setTitle(event.currentTarget.value) : undefined} type={"min" in range ? "number" : "text"} {...range}
                  max={"min" in range ? maxDuration : undefined} data-initial-focus={index === 0 || undefined}
                  placeholder={name === "mtpeCode" ? "MTPE-10038" : undefined}
                  aria-invalid={error?.field === name || undefined}
                  aria-describedby={error?.field === name ? "error-alta" : undefined}
                  className={`${field} ${name === "mtpeCode" ? "font-mono" : ""}`} />
                {name === "title" && <TitlePreview value={title} />}
                {error?.field === name && <p id="error-alta" role="alert" className="text-xs font-semibold text-rose-700">{error.message}</p>}
              </div>
            ))}
            {!cloneId && <>
              <div className="col-span-2 grid gap-1.5">
                <label htmlFor="alta-destination" className="text-xs font-bold text-mt-secondary">Destino</label>
                <input id="alta-destination" name="destination" className={field} aria-describedby="alta-destination-help" />
                <p id="alta-destination-help" className="text-xs text-mt-muted">Primera ciudad o país del recorrido</p>
              </div>
              <label className="col-span-2 grid gap-1.5 text-xs font-bold text-mt-secondary">Etiqueta de vuelo
                <select name="flightLabel" defaultValue="" className={field}>
                  <option value="">Sin etiqueta</option>
                  <option>Vuelo incluido</option>
                  <option>Vuelo no incluido</option>
                </select>
              </label>
            </>}
            {error && !error.field && <p role="alert" className="col-span-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error.message}</p>}
          </form>
        </AdminDialog>
      )}
      {importing && <WordDialog onClose={() => setImporting(false)} onApply={async (selection) => {
        for (const name of [...fields.map((field) => field.name), "destination", "flightLabel"] as const) {
          const value = selection.general?.[name];
          const input = form.current?.elements.namedItem(name);
          if (value !== undefined && (input instanceof HTMLInputElement || input instanceof HTMLSelectElement)) input.value = value === null ? "" : String(value);
        }
        if (selection.general?.title) setTitle(selection.general.title);
        setWord({ ...word, ...selection });
        setError(null);
        reviewWord();
        setImporting(false);
        return undefined;
      }} />}
    </>
  );
}
