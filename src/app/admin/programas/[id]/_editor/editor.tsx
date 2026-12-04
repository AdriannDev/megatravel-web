"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { Role } from "../../../../../lib/auth/session";
import type { Completeness } from "../../../../../lib/content/completeness";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import DeleteProgram from "../../_programas/delete";
import NewProgram from "../../_programas/new";
import { saveBlockAction, setProgramState, updateProgram } from "../../actions";
import General, { collections, control, validateGeneral, validateGeneralField, type Catalogs, type GeneralData, type GeneralErrors } from "./general";
const titles = ["General, ruta y vuelo", "Salidas y fechas", "Galería y recursos", "Incluye, no incluye y recurso visual",
  "Itinerario día a día", "Hoteles, tarifas y suplementos", "Tours opcionales", "Experiencias de pasajeros", "Relacionados y condiciones"];
const states = { borrador: "Borrador", publicado: "Publicado", retirado: "Retirado" };
export const errors = { conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar",
  forbidden: "Tu rol no permite realizar esta acción", validation: "Revisa los campos indicados antes de guardar",
  connection: "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar" };
type Group = "general" | (typeof collections)[number][0];
const groups: Group[] = ["general", ...collections.map(([key]) => key)];

export function refreshCurrentData(open: boolean, refresh: () => void) {
  if (!open) refresh();
}

export async function saveEditor(id: string, version: number, data: FormData, dirty: Group[], publish: boolean) {
  const saved: Group[] = [];
  if (dirty.includes("general")) {
    const fieldErrors = validateGeneral(data);
    if (Object.keys(fieldErrors).length) return { version, saved, error: "validation" as const, fieldErrors };
  }
  const fields = Array.from(data).filter(([key]) => key !== "cities" && !groups.some((block) => block === key));
  const general = Object.fromEntries(fields.map(([key, value]) =>
    [key, key === "days" || key === "nights" ? Number(value) : String(value).trim() || null]));
  try {
    for (const group of groups.filter((group) => dirty.includes(group))) {
      const result = await (group === "general" ? updateProgram(id, version, { ...general,
        cities: data.getAll("cities").map((value) => String(value).trim()).filter(Boolean) }) : saveBlockAction(id, version, group, data.getAll(group)));
      if ("error" in result) {
        const invalidCruise = result.error === "validation" && group === "general" && general.cruiseLineId;
        return { version, saved, error: result.error, fieldErrors: invalidCruise ? { cruiseLineId: "Elige una naviera disponible" } : undefined };
      }
      version = result.version;
      saved.push(group);
    }
    if (!publish) return { version, saved };
    const result = await setProgramState(id, "publicado", "Publicación desde el CMS");
    return "error" in result ? { version, saved, error: result.error } : { version: result.version, saved };
  } catch {
    return { version, saved, error: "connection" as const };
  }
}

export default function Editor({ general, role, progress, catalogs, children }: {
  general: GeneralData; role: Role; progress: Completeness; catalogs: Catalogs; children: ReactNode;
}) {
  const { id, title, mtpeCode, state } = general;
  const router = useRouter();
  const version = useRef(general.version);
  const [dirty, setDirty] = useState<Group[]>([]);
  const [error, setError] = useState<keyof typeof errors>();
  const [fieldErrors, setFieldErrors] = useState<GeneralErrors>({});
  const [status, setStatus] = useState("");
  const [reset, setReset] = useState(general.version);
  const leave = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const focusField = useRef<string>(undefined);
  const destination = useRef("");
  const [pending, start] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const canEdit = role !== "marketing";
  const review = error === "conflict" || error === "connection";
  const mark = (group: Group) => setDirty((previous) => previous.includes(group) ? previous : [...previous, group]);
  useEffect(() => {
    const name = focusField.current;
    if (pending || !name) return;
    form.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
    focusField.current = undefined;
  }, [pending, fieldErrors]);
  useEffect(() => {
    if (!dirty.length || !canEdit) return;
    const scope = new AbortController();
    const follow = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.origin !== location.origin || link.target || link.hasAttribute("download") || event.defaultPrevented || event.button ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.pathname === location.pathname) return;
      event.preventDefault();
      destination.current = `${link.pathname}${link.search}${link.hash}`;
      leave.current?.showModal();
    };
    window.addEventListener("beforeunload", (event) => event.preventDefault(), { signal: scope.signal });
    document.addEventListener("click", follow, { capture: true, signal: scope.signal });
    return () => scope.abort();
  }, [dirty.length, canEdit]);
  const index = <ol>{titles.map((title, position) => <li key={title}>
    <a href={`#bloque-${position + 1}`} className={`${control} flex items-center border-transparent hover:underline`} onClick={(event) => {
      event.currentTarget.closest("details")?.removeAttribute("open");
      document.getElementById(`bloque-${position + 1}`)?.focus();
    }}>{position + 1}. {title} · {progress.blocks[position] ? "Listo" : "Incompleto"}</a>
  </li>)}</ol>;
  return <>
    {canEdit && <dialog ref={leave} aria-labelledby="titulo-salir" className="m-auto max-h-full w-full max-w-md overflow-auto rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink">
      <h2 id="titulo-salir" className="mb-4 text-xl font-semibold">¿Salir sin guardar los cambios?</h2>
      <button className={`${control} mr-2`} onClick={() => leave.current?.close()}>Seguir editando</button>
      <button className={`${control} bg-cms-primary text-cms-on-primary`} onClick={() => { leave.current?.close(); setDirty([]); router.push(destination.current); }}>Salir sin guardar</button>
    </dialog>}
    <header className="grid gap-2 wrap-anywhere">
      <p className="font-semibold">{formatMtpe(mtpeCode)}</p><h1 tabIndex={-1} className="text-xl font-semibold">{title}</h1>
      <p>{states[state]} · {progress.ready}/9 bloques listos{!canEdit && " · Solo lectura"}</p>
      {canEdit && <fieldset disabled={pending} className="grid gap-2 md:flex md:flex-wrap">
        <button form="editor-general" className={control} disabled={review || !dirty.length}>{state === "publicado" ? "Guardar cambios" : "Guardar borrador"}</button>
        {state !== "publicado" && <button form="editor-general" name="group" value="publish" disabled={review}
          className={`${control} bg-cms-primary text-cms-on-primary`}>Publicar</button>}
        <NewProgram cloneId={id} returnHref="/admin/programas" />
        {role === "administrador" && <DeleteProgram program={general} returnHref="/admin/programas" />}
      </fieldset>}
      {canEdit && <p role="status">{pending ? "Guardando…" : refreshing ? "Cargando" : [dirty.length ? "Cambios sin guardar" : "", status].filter(Boolean).join(" · ")}</p>}
      {error && <p role="alert" className="text-cms-danger">{errors[error]}</p>}
    </header>
    <div className="grid gap-4 xl:grid-cols-[auto_minmax(0,1fr)]">
      <nav aria-label="Bloques del programa" className="max-w-full rounded-lg bg-cms-surface p-4 xl:self-start">
        <details className="md:hidden"><summary className={`${control} cursor-pointer py-2`}>Ir al bloque</summary>{index}</details>
        <div className="hidden md:block">{index}</div>
      </nav>
      <div className="grid min-w-0 gap-4">{titles.map((title, position) => <section key={title} className="grid min-w-0 gap-2 rounded-lg border border-cms-border bg-cms-surface p-4">
        <h2 id={`bloque-${position + 1}`} tabIndex={-1} className="text-xl font-semibold focus-visible:outline-2 focus-visible:outline-cms-focus">{position + 1}. {title}</h2>
        <p>{progress.blocks[position] ? "Listo" : "Incompleto"}</p>
        {position === 0 && (canEdit ? <form id="editor-general" ref={form} key={reset} noValidate onBlur={(event) => {
          const field = event.target;
          if (field instanceof HTMLInputElement && field.required) {
            setFieldErrors((previous) => ({ ...previous, [field.name]: validateGeneralField(field.name, field.value) }));
          }
        }} onChange={(event) => {
          const name = (event.target as Element).getAttribute("name");
          if (name && fieldErrors[name]) setFieldErrors((previous) => ({ ...previous, [name]: undefined }));
          mark(groups.find((group) => group === name) ?? "general");
        }} onSubmit={(event) => {
          event.preventDefault();
          if (pending || review) return;
          const data = new FormData(event.currentTarget);
          const target = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
          const publish = target === "publish";
          start(async () => {
            const result = await saveEditor(id, version.current, data, dirty.filter((group) => !target || publish || group === target), publish);
            version.current = result.version;
            setDirty((previous) => previous.filter((group) => !result.saved.includes(group)));
            focusField.current = Object.keys(result.fieldErrors ?? {})[0];
            if (result.fieldErrors || result.saved.includes("general")) setFieldErrors(result.fieldErrors ?? {});
            setError(result.error);
            setStatus(result.error ? "" : publish ? "Programa publicado" : "Cambios guardados");
            if (result.error !== "conflict" && result.error !== "connection" &&
              (!result.fieldErrors || result.fieldErrors.cruiseLineId)) router.refresh();
          });
        }}>
          <fieldset disabled={pending} className="grid gap-4"><General data={general} catalogs={catalogs} blocked={review}
            errors={fieldErrors} changed={() => mark("general")} /></fieldset>
          {review && <details><summary className={control} onClick={(event) =>
            refreshCurrentData(event.currentTarget.closest("details")?.open ?? false, () => startRefresh(() => router.refresh()))
          }>Ver datos actuales</summary>
            {!refreshing && <General data={general} />}
            <button type="button" disabled={pending || refreshing} className={control} onClick={() => {
              version.current = general.version; setDirty([]); setFieldErrors({}); setError(undefined); setReset(reset + 1);
              document.getElementById("bloque-1")?.focus();
            }}>Volver a editar</button>
          </details>}
        </form> : <General data={general} />)}
        {position === 1 && children}
        {position === 2 && <ul>{["Imagen principal", "Galería", "Recursos descargables"].map((item) =>
          <li key={item}>{item} · Llega con la Biblioteca Visual</li>)}<li>Los documentos estarán disponibles con las descargas</li></ul>}
      </section>)}</div>
    </div>
  </>;
}
