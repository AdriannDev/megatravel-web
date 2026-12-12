"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { Block } from "../../../../../lib/content/blocks";
import type { Completeness } from "../../../../../lib/content/completeness";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import DeleteProgram from "../../_programas/delete";
import NewProgram from "../../_programas/new";
import { saveBlockAction, setProgramState, updateProgram } from "../../actions";
import Block4, { type IncludesData } from "./block-4";
import Block5 from "./block-5";
import Block6, { type PricesData } from "./block-6";
import Block7, { type ToursData } from "./block-7";
import Block8 from "./block-8";
import Block9, { type RelatedData } from "./block-9";
import General, { collections, control, orderedCollections, validateGeneral, validateGeneralField, type Catalogs, type GeneralData, type GeneralErrors } from "./general";
import type { PastedDay } from "../../../../../lib/content/paste";
const titles = ["General, ruta y vuelo", "Salidas y fechas", "Galería y recursos", "Incluye, no incluye y recurso visual",
  "Itinerario día a día", "Hoteles, tarifas y suplementos", "Tours opcionales", "Experiencias de pasajeros", "Relacionados"];
const states = { borrador: "Borrador", publicado: "Publicado", retirado: "Retirado" };
export const errors = { conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar",
  forbidden: "Tu rol no permite realizar esta acción", validation: "Revisa los campos indicados antes de guardar",
  connection: "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar" };
type GeneralGroup = "general" | (typeof collections | typeof orderedCollections)[number][0];
const groups: GeneralGroup[] = ["general", ...[...orderedCollections, ...collections].map(([key]) => key)];
type ProgramField = "embedUrl" | "hotelNotes" | "rateNotes" | "supplementNotes";
type DraftGroup = Exclude<Block, GeneralGroup> | ProgramField;
type Group = GeneralGroup | DraftGroup;
type Write = { rows: unknown[] } | { value: string | string[] | null };
type Drafts = Partial<Record<DraftGroup, Write | null>>;
export type BlockEditing = {
  blocked: boolean;
  failed: DraftGroup | undefined;
  stage: (group: DraftGroup, write: Write | null | undefined) => void;
  save: (group: DraftGroup) => void;
  isDirty: (group: DraftGroup) => boolean;
};
type Content = { includes: IncludesData; itinerary: PastedDay[]; prices: PricesData; tours: ToursData; related: RelatedData };
const positions: Partial<Record<DraftGroup, number>> = {
  lists: 3, embedUrl: 3, itinerary: 4, hotels: 5, rates: 5, supplements: 5, hotelNotes: 5, rateNotes: 5, supplementNotes: 5,
  tours: 6, sharedTours: 6, related: 8,
};

function ContentBlock({ content, position, owner, editing }: { content: Content; position: number; owner: string; editing?: BlockEditing }) {
  if (position === 3) return <Block4 data={content.includes} editing={editing} />;
  if (position === 4) return <Block5 itinerary={content.itinerary} editing={editing} />;
  if (position === 5) return <Block6 data={content.prices} editing={editing} />;
  if (position === 6) return <Block7 data={content.tours} editing={editing} />;
  if (position === 7) return <Block8 />;
  return <Block9 data={content.related} owner={owner} editing={editing} />;
}

export function refreshCurrentData(open: boolean, refresh: () => void) {
  if (!open) refresh();
}

export async function saveEditor(id: string, version: number, data: FormData, dirty: Group[], publish: boolean, drafts: Drafts = {}, badInputs: string[] = []) {
  const saved: Group[] = [];
  if (dirty.includes("general")) {
    const fieldErrors = validateGeneral(data, badInputs);
    if (Object.keys(fieldErrors).length) return { version, saved, error: "validation" as const, fieldErrors };
  }
  const fields = Array.from(data).filter(([key]) => key !== "cities" && !groups.some((block) => block === key));
  const general = Object.fromEntries(fields.map(([key, value]) => {
    if (key === "newBadgeEnabled" || key === "useGlobalConditions") return [key, data.getAll(key).includes("on")];
    const text = String(value).trim();
    const numeric = key === "days" || key === "nights";
    return [key, numeric && text ? Number(text) : text || null];
  }));
  let active: DraftGroup | undefined;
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
    for (const group of Object.keys(drafts) as DraftGroup[]) {
      if (!dirty.includes(group)) continue;
      active = group;
      const draft = drafts[group];
      if (!draft) return { version, saved, error: "validation" as const, failed: group };
      const result = await ("rows" in draft ? saveBlockAction(id, version, group, draft.rows) :
        updateProgram(id, version, { [group]: draft.value }));
      if ("error" in result) return { version, saved, error: result.error, failed: group };
      version = result.version;
      saved.push(group);
    }
    active = undefined;
    if (!publish) return { version, saved };
    const result = await setProgramState(id, "publicado", "Publicación desde el CMS");
    return "error" in result ? { version, saved, error: result.error } : { version: result.version, saved };
  } catch {
    return { version, saved, error: "connection" as const, failed: active };
  }
}

export default function Editor({ general, canEdit, canDelete, progress, catalogs, content, children }: {
  general: GeneralData; canEdit: boolean; canDelete: boolean; progress: Pick<Completeness, "blocks" | "ready">; catalogs: Catalogs; content?: Content; children: ReactNode;
}) {
  const { id, title, mtpeCode, state } = general;
  const router = useRouter();
  const version = useRef(general.version);
  const drafts = useRef<Drafts>({});
  const saving = useRef(false);
  const [dirty, setDirty] = useState<Group[]>([]);
  const [error, setError] = useState<keyof typeof errors>();
  const [fieldErrors, setFieldErrors] = useState<GeneralErrors>({});
  const [failed, setFailed] = useState<DraftGroup>();
  const [status, setStatus] = useState("");
  const [reset, setReset] = useState(general.version);
  const leave = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const focusField = useRef<string>(undefined);
  const destination = useRef("");
  const [pending, start] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const review = error === "conflict" || error === "connection";
  const mark = (group: Group) => setDirty((previous) => previous.includes(group) ? previous : [...previous, group]);
  useEffect(() => {
    const name = focusField.current;
    if (pending) return;
    if (name) {
      form.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
      focusField.current = undefined;
    } else if (failed && error === "validation") {
      const group = document.querySelector<HTMLElement>(`[data-editor-group="${failed}"]`);
      (group?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? group)?.focus();
    }
  }, [pending, fieldErrors, failed, error]);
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
  const submit = (target?: Group | "publish") => {
    const formElement = form.current;
    if (!formElement || saving.current || review || !canEdit) return;
    const data = new FormData(formElement);
    const badInputs: string[] = [];
    for (const [name, value] of data) {
      if (value !== "") continue;
      const field = formElement.elements.namedItem(name);
      if (field instanceof HTMLInputElement && field.validity.badInput) badInputs.push(name);
    }
    const publish = target === "publish";
    saving.current = true;
    start(async () => {
      const result = await saveEditor(id, version.current, data, dirty.filter((group) => !target || publish || group === target), publish, drafts.current, badInputs);
      version.current = result.version;
      for (const group of result.saved) if (Object.hasOwn(drafts.current, group)) delete drafts.current[group as DraftGroup];
      setDirty((previous) => previous.filter((group) => !result.saved.includes(group)));
      focusField.current = Object.keys(result.fieldErrors ?? {})[0];
      if (result.fieldErrors || result.saved.includes("general")) setFieldErrors(result.fieldErrors ?? {});
      setError(result.error);
      setFailed(result.failed);
      setStatus(result.error ? "" : publish ? "Programa publicado" : "Cambios guardados");
      if ((result.saved.length || !result.error || result.error === "forbidden" || result.fieldErrors?.cruiseLineId) &&
        result.error !== "conflict" && result.error !== "connection") router.refresh();
      saving.current = false;
    });
  };
  const editing: BlockEditing | undefined = canEdit ? {
    blocked: review,
    failed,
    stage(group, write) {
      if (saving.current || review) return;
      if (write === undefined) {
        delete drafts.current[group];
        setDirty((previous) => previous.filter((entry) => entry !== group));
        return;
      }
      drafts.current[group] = write;
      mark(group);
    },
    save: submit,
    isDirty: (group) => dirty.includes(group),
  } : undefined;
  const recoveryPosition = failed ? positions[failed] : undefined;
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
        {canDelete && <DeleteProgram program={general} returnHref="/admin/programas" />}
      </fieldset>}
      {canEdit && <p role="status">{pending ? "Guardando…" : refreshing ? "Cargando" : [dirty.length ? "Cambios sin guardar" : "", status].filter(Boolean).join(" · ")}</p>}
      {error && <p role="alert" className="text-cms-danger">{errors[error]}</p>}
      {review && <details className="min-w-0" key={failed}><summary className={control} onClick={(event) =>
        refreshCurrentData(event.currentTarget.closest("details")?.open ?? false, () => startRefresh(() => router.refresh()))
      }>Ver datos actuales</summary>
        {refreshing ? <p role="status">Cargando</p> : recoveryPosition !== undefined && content ?
          <ContentBlock content={content} position={recoveryPosition} owner={id} /> : <General data={general} />}
        <button type="button" disabled={pending || refreshing} className={control} onClick={(event) => {
          event.currentTarget.closest("details")?.removeAttribute("open");
          version.current = general.version; drafts.current = {}; setDirty([]); setFieldErrors({});
          setError(undefined); setFailed(undefined); setReset(reset + 1);
          document.getElementById(`bloque-${(recoveryPosition ?? 0) + 1}`)?.focus();
        }}>Volver a editar</button>
      </details>}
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
          if (field instanceof HTMLInputElement) {
            const error = validateGeneralField(field.name, field.value, field.validity.badInput);
            if (error || fieldErrors[field.name]) setFieldErrors((previous) => ({ ...previous, [field.name]: error }));
          }
        }} onChange={(event) => {
          const name = (event.target as Element).getAttribute("name");
          if (!name) return;
          if (fieldErrors[name]) setFieldErrors((previous) => ({ ...previous, [name]: undefined }));
          mark(groups.find((group) => group === name) ?? "general");
        }} onSubmit={(event) => {
          event.preventDefault();
          const target = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
          submit((target || undefined) as Group | "publish" | undefined);
        }}>
          <fieldset disabled={pending} className="grid gap-4"><General data={general} catalogs={catalogs} blocked={review}
            errors={fieldErrors} changed={() => mark("general")} changedCollection={mark} /></fieldset>
        </form> : <General data={general} />)}
        {position === 1 && children}
        {position === 2 && <ul>{["Imagen principal", "Galería", "Recursos descargables"].map((item) =>
          <li key={item}>{item} · Llega con la Biblioteca Visual</li>)}<li>Los documentos estarán disponibles con las descargas</li></ul>}
        {content && position >= 3 && (canEdit ?
          <fieldset key={reset} disabled={pending} className="grid min-w-0 gap-4">
            <ContentBlock content={content} position={position} owner={id} editing={editing} />
          </fieldset> : <ContentBlock content={content} position={position} owner={id} />)}
      </section>)}</div>
    </div>
  </>;
}
