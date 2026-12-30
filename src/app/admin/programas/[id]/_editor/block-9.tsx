import { ArrowDown, ArrowUp, Plus, Save, Search, Sparkles, Trash2 } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { formatMtpe, parseMtpe } from "../../../../../lib/content/mtpe";
import { buttonPrimary, buttonSecondary, field, segmented, segmentedItem } from "../../../_ui/styles";
import { searchProgramsAction } from "../../actions";
import { ListEditor, stageLists, type IncludesData, type ListItem } from "./block-4";
import { SaveButton, blockInput, heading, hint, iconButton, panel, requiredText } from "./block-5";
import type { BlockEditing } from "./editor";
import Downloads from "./downloads";
import { RestoreButton, TextField, type GeneralData } from "./general";

type Program = { id: string; mtpeCode: number; title: string };
export type RelatedData = { programs: Program[] };
const automaticHelp = "La ficha sugiere hasta 8 programas publicados que comparten alguna zona con este programa.";

/** Manual selection by MTPE code: search one program, add it, reorder with arrows and remove. */
function ManualSelection({ programs, owner, editing, stage }: { programs: Program[]; owner: string; editing: BlockEditing; stage: (next: Program[]) => void }) {
  const [query, setQuery] = useState("");
  const [queryError, setQueryError] = useState("");
  const [result, setResult] = useState<Program | null>();
  const [loadError, setLoadError] = useState(false);
  const [pending, start] = useTransition();
  const search = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const id = useId();
  const validateQuery = () => query.trim() ? (parseMtpe(query) === null ? "Introduce un código MTPE válido" : "") : requiredText;
  const focusRow = (program?: Program) => requestAnimationFrame(() => {
    if (program) document.getElementById(`${id}-${program.id}`)?.focus();
    else search.current?.focus();
  });
  return <div className="grid min-w-0 gap-3">
    {programs.length ? <ol aria-label="Programas relacionados" className="grid gap-2">{programs.map((program, index) => {
      const mtpe = formatMtpe(program.mtpeCode);
      return <li key={program.id} id={`${id}-${program.id}`} tabIndex={-1}
        className="flex min-w-0 items-center gap-3 rounded-xl border border-mt-border bg-mt-canvas py-1 ps-3 pe-1 focus-visible:outline-2 focus-visible:outline-mt-blue">
        <div className="min-w-0 flex-1"><p className="font-mono text-xs font-bold text-mt-blue">{mtpe}</p>
          <p className="truncate text-sm font-bold text-mt-ink">{program.title}</p></div>
        {([-1, 1] as const).map((offset) => {
          const label = offset < 0 ? "Subir" : "Bajar";
          const Icon = offset < 0 ? ArrowUp : ArrowDown;
          const adjacent = programs[index + offset];
          return <button type="button" className={iconButton} key={offset} disabled={!adjacent} aria-label={`${label} ${mtpe}`}
            onClick={() => {
              const next = [...programs];
              next[index] = adjacent;
              next[index + offset] = program;
              stage(next);
              focusRow(program);
            }}><Icon className="size-4" aria-hidden="true" /></button>;
        })}
        <button type="button" className={`${iconButton} hover:bg-rose-50 hover:text-rose-700`} aria-label={`Quitar ${mtpe}`} onClick={() => {
          stage(programs.filter((item) => item.id !== program.id));
          focusRow(programs[index + 1] ?? programs[index - 1]);
        }}><Trash2 className="size-4" aria-hidden="true" /></button>
      </li>;
    })}</ol> : <p className="text-sm text-mt-muted">Sin programas elegidos: mientras la lista esté vacía, la ficha usa la sugerencia automática.</p>}
    <form className="grid min-w-0 gap-2" noValidate onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      request.current++;
      setResult(undefined);
      setLoadError(false);
      search.current?.focus();
    }} onSubmit={(event) => {
      event.preventDefault();
      if (pending || editing.blocked) return;
      const code = parseMtpe(query);
      if (code === null) {
        setQueryError(validateQuery());
        search.current?.focus();
        return;
      }
      setQueryError("");
      setResult(undefined);
      setLoadError(false);
      const current = ++request.current;
      start(async () => {
        try {
          const matches = await searchProgramsAction(formatMtpe(code));
          if (request.current === current) setResult(matches.find((item) => item.mtpeCode === code && item.id !== owner) ?? null);
        } catch {
          if (request.current === current) setLoadError(true);
        }
      });
    }}>
      <div className="grid min-w-0 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="grid min-w-0 gap-1.5 text-xs font-bold text-mt-secondary">Añadir por código MTPE
          <input ref={search} value={query} readOnly={pending} placeholder="Ej. MTPE-10040" className={`${blockInput} font-mono`}
            aria-invalid={queryError ? true : undefined} aria-describedby={queryError ? `${id}-error` : undefined}
            onBlur={() => { if (query) setQueryError(validateQuery()); }} onChange={(event) => {
              setQuery(event.target.value);
              setQueryError("");
              setResult(undefined);
              setLoadError(false);
            }} />
        </label>
        <button type="submit" className={buttonSecondary} disabled={pending}><Search className="size-3.5" aria-hidden="true" />{loadError ? "Reintentar" : "Buscar"}</button>
      </div>
      {queryError && <p id={`${id}-error`} className="text-xs font-semibold text-rose-700">{queryError}</p>}
      {loadError && <p role="alert" className="text-xs font-semibold text-rose-700">No se pudo cargar esta sección</p>}
      {pending && <p role="status" className="text-xs text-mt-muted">Cargando</p>}
      {result === null && <p role="status" className="text-xs text-mt-secondary">No encontramos programas. Prueba otra búsqueda</p>}
      {result && (programs.some(({ id }) => id === result.id) ? <p role="status" className="text-xs text-mt-secondary">Este programa ya está relacionado</p> :
        <button type="button" className={`${buttonSecondary} justify-self-start wrap-anywhere`} onClick={() => {
          stage([...programs, result]);
          setQuery("");
          setResult(undefined);
          focusRow(result);
        }}><Plus className="size-3.5" aria-hidden="true" />Añadir {formatMtpe(result.mtpeCode)} · {result.title}</button>)}
    </form>
  </div>;
}

/**
 * Section 9 «Relacionados y condiciones» (brechas §1.3). Related: automatic (any shared zone, as the public page, spec 017) or
 * manual by MTPE; the mode is whether `program_related` has rows. The subtitle, «Usar plantilla global» and the legal notice
 * belong to the general form (`form="editor-general"`); the program's own conditions are the `condicion` kind of `lists`.
 */
export default function Block9({ data, includes, general, owner, editing, changed, canConfigure, importedConditions }: {
  data: RelatedData; includes: IncludesData; general: GeneralData; owner: string; editing?: BlockEditing;
  changed?: (target?: "conditions" | "legalNotice") => void; canConfigure?: boolean; importedConditions?: string[];
}) {
  const [programs, setPrograms] = useState(data.programs);
  const [manual, setManual] = useState(data.programs.length > 0);
  const [useGlobal, setUseGlobal] = useState(general.useGlobalConditions);
  const [legalNotice, setLegalNotice] = useState(general.legalNotice ?? "");
  const savedConditions = includes.items.filter((item) => item.kind === "condicion").map(({ body }) => body);
  const [local, setLocal] = useState({ source: importedConditions, items: importedConditions ?? savedConditions });
  const conditions = local.source === importedConditions ? local.items : importedConditions ?? savedConditions;
  const setConditions = (items: string[]) => setLocal({ source: importedConditions, items });
  const id = useId();
  const stage = (next: Program[]) => {
    setPrograms(next);
    editing?.stage("related", { rows: next.map((program) => program.id) });
  };
  const edits = editing && changed;
  const globalList = <div className="grid gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
    <p className="text-xs font-extrabold text-emerald-900">Plantilla global de Megatravel</p>
    {includes.defaultConditions.length ? <ul className="grid list-inside list-disc gap-1 text-sm text-emerald-950">
      {includes.defaultConditions.map((body, index) => <li key={index} className="wrap-anywhere">{body}</li>)}</ul> :
      <p className="text-sm text-emerald-950">La plantilla global está vacía. {canConfigure ?
        <a className="inline-flex min-h-11 items-center font-bold underline" href="/admin/administracion">Completar en Administración</a> :
        "Pide a un administrador que la complete."}</p>}
  </div>;

  return <div className="grid min-w-0 gap-5">
    <section aria-labelledby={`${id}-related`} className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 id={`${id}-related`} className={heading}>Programas relacionados («Sigue explorando»)</h3>
          <p className={hint}>Elige entre la sugerencia automática por zona o una selección manual por código MTPE.</p></div>
        {editing ? <div role="group" aria-label="Modo de programas relacionados" className={segmented}>
          <button type="button" aria-pressed={!manual} disabled={editing.blocked} className={segmentedItem} onClick={() => {
            setManual(false);
            if (programs.length) stage([]);
          }}><Sparkles className="size-3.5" aria-hidden="true" />Automático por zona</button>
          <button type="button" aria-pressed={manual} disabled={editing.blocked} className={segmentedItem} onClick={() => setManual(true)}>
            Selección manual (MTPE)</button>
        </div> : <span className="rounded-full border border-mt-border-strong px-2.5 py-0.5 text-xs font-bold text-mt-secondary">
          {data.programs.length ? "Selección manual" : "Automático por zona"}</span>}
      </div>
      {edits ? <TextField name="relatedSubtitle" data={general} form="editor-general" changed={() => changed()} /> :
        <p className="text-sm text-mt-secondary"><span className="font-bold">Subtítulo: </span>{general.relatedSubtitle || "Sin subtítulo"}</p>}
      <div data-editor-group="related" tabIndex={-1} className="grid min-w-0 gap-3">
        {!editing ? data.programs.length ? <ol className="grid gap-2 sm:grid-cols-2">{data.programs.map((program) =>
          <li key={program.id} className="rounded-xl border border-mt-border bg-mt-canvas px-3 py-2 wrap-anywhere">
            <p className="font-mono text-xs font-bold text-mt-blue">{formatMtpe(program.mtpeCode)}</p>
            <p className="text-sm font-bold text-mt-ink">{program.title}</p></li>)}</ol> :
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">{automaticHelp}</p> :
          manual ? <fieldset disabled={editing.blocked} className="min-w-0"><legend className="sr-only">Selección manual</legend>
            <ManualSelection programs={programs} owner={owner} editing={editing} stage={stage} /></fieldset> :
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">{automaticHelp}
              {data.programs.length > 0 && " Al guardar se quitará la selección manual."}</p>}
        {editing && <div className="flex justify-end"><SaveButton group="related" editing={editing} label="Guardar relacionados" /></div>}
      </div>
    </section>
    <section aria-labelledby={`${id}-conditions`} className={panel}>
      <div><h3 id={`${id}-conditions`} className={heading}>Condiciones del programa</h3>
        <p className={hint}>Hereda la plantilla global o personaliza excepciones puntuales para este MTPE.</p></div>
      {edits ? <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-mt-blue-soft px-3 text-xs font-bold text-mt-blue">
        <input name="useGlobalConditions" type="hidden" value="off" form="editor-general" />
        <input name="useGlobalConditions" type="checkbox" form="editor-general" checked={useGlobal} className="size-4 accent-mt-blue"
          onChange={(event) => { setUseGlobal(event.currentTarget.checked); changed("conditions"); }} />Usar plantilla global de Megatravel
        </label>
        <RestoreButton editing={editing} target="conditions" label="condiciones del programa"
          dirty={editing.isDirty("conditions") || conditions.length !== savedConditions.length || conditions.some((item, i) => item !== savedConditions[i])}
          onRestored={() => {
            setUseGlobal(true);
            setConditions(savedConditions);
            const lists = editing.draft("lists");
            if (!lists || !("rows" in lists)) return;
            // Section 4 shares the lists write. Keep its changes when discarding unsaved conditions.
            const other = (items: ListItem[]) => items.filter((item) => item.kind !== "condicion");
            const saved = other(includes.items);
            const draft = other(lists.rows as ListItem[]);
            if (draft.length === saved.length && draft.every(({ kind, body }, i) => kind === saved[i].kind && body === saved[i].body)) {
              editing.stage("lists", undefined);
            } else stageLists(editing, includes.items, { condicion: savedConditions });
          }} />
      </div> : <p className="text-sm text-mt-secondary"><span className="font-bold">Usar plantilla global de Megatravel: </span>{general.useGlobalConditions ? "Sí" : "No"}</p>}
      {(edits ? useGlobal : general.useGlobalConditions) && globalList}
      <div data-editor-group="lists" className="grid min-w-0 gap-3">
        {editing && useGlobal && conditions.some((item) => item.trim()) &&
          <p className="text-sm text-mt-secondary">La ficha pública usa la plantilla global. Las condiciones propias se guardan sin mostrarse.</p>}
        <ListEditor kind="condicion" items={editing ? conditions : savedConditions} editing={editing} change={editing && ((items) => {
          setConditions(items);
          stageLists(editing, includes.items, { condicion: items.map((item) => item.trim()).filter(Boolean) });
        })} />
        {editing && <div className="flex justify-end"><SaveButton group="lists" editing={editing} label="Guardar condiciones propias" /></div>}
      </div>
      {edits ? <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${id}-legal`} className="text-xs font-bold text-mt-secondary">Aviso legal</label>
          <RestoreButton editing={editing} target="legalNotice" label="aviso legal" dirty={editing.isDirty("legalNotice")}
            onRestored={() => setLegalNotice("")} />
        </div>
        <textarea id={`${id}-legal`} name="legalNotice" form="editor-general" rows={3} className={field} value={legalNotice}
          onChange={(event) => { setLegalNotice(event.target.value); changed("legalNotice"); }} />
      </div> : <div className="text-sm"><p className="text-xs font-bold text-mt-secondary">Aviso legal</p>
        <p className="mt-0.5 whitespace-pre-wrap wrap-anywhere text-mt-ink">{general.legalNotice || "Sin aviso legal"}</p></div>}
      {edits && <button type="submit" form="editor-general" name="group" value="general" className={`${buttonPrimary} justify-self-end`}
        disabled={editing.blocked || !editing.isDirty("general")}><Save className="size-3.5" aria-hidden="true" />Guardar subtítulo y condiciones</button>}
    </section>
    <Downloads programId={owner} conditions />
  </div>;
}
