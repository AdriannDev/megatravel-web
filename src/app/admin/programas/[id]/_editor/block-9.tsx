import { useId, useRef, useState, useTransition } from "react";
import { formatMtpe, parseMtpe } from "../../../../../lib/content/mtpe";
import { searchProgramsAction } from "../../actions";
import { BlockField, blockInput, requiredText } from "./block-5";
import type { BlockEditing } from "./editor";
import { control } from "./general";

type Program = { id: string; mtpeCode: number; title: string };
export type RelatedData = { programs: Program[]; conditions: string | null };

export default function Block9({ data, owner, editing }: { data: RelatedData; owner: string; editing?: BlockEditing }) {
  const [programs, setPrograms] = useState(data.programs);
  const [conditions, setConditions] = useState(data.conditions ?? "");
  const [query, setQuery] = useState("");
  const [queryError, setQueryError] = useState("");
  const [result, setResult] = useState<Program | null>();
  const [loadError, setLoadError] = useState(false);
  const [pending, start] = useTransition();
  const search = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const id = useId();
  const visible = editing ? programs : data.programs;
  const validateQuery = () => query.trim() ? (parseMtpe(query) === null ? "Introduce un código MTPE válido" : "") : requiredText;
  const stage = (next: Program[]) => {
    setPrograms(next);
    editing?.stage("related", { rows: next.map((program) => program.id) });
  };
  const focusRow = (program?: Program) => requestAnimationFrame(() => {
    if (program) document.getElementById(`${id}-${program.id}`)?.focus();
    else search.current?.focus();
  });

  return <>
    <fieldset data-editor-group="related" tabIndex={-1} disabled={editing?.blocked} className="grid min-w-0 gap-2">
      <legend className="font-semibold">Programas relacionados</legend>
      {visible.length ? <ol className="grid min-w-0 gap-2">{visible.map((program, index) => {
        const mtpe = formatMtpe(program.mtpeCode);
        return <li key={program.id} id={`${id}-${program.id}`} tabIndex={editing ? -1 : undefined}
          className="grid min-w-0 gap-2 wrap-anywhere focus-visible:outline-2 focus-visible:outline-cms-focus">
          <p>{mtpe} · {program.title}</p>
          {editing && <div className="flex flex-wrap gap-2">
            {([-1, 1] as const).map((offset) => {
              const label = offset < 0 ? "Subir" : "Bajar";
              const adjacent = visible[index + offset];
              return <button type="button" className={control} key={offset} disabled={!adjacent} aria-label={`${label} ${mtpe}`}
                onClick={() => {
                  const next = [...visible];
                  next[index] = adjacent;
                  next[index + offset] = program;
                  stage(next);
                  focusRow(program);
                }}>{label}</button>;
            })}
            <button type="button" className={control} aria-label={`Quitar ${mtpe}`} onClick={() => {
              stage(visible.filter((item) => item.id !== program.id));
              focusRow(visible[index + 1] ?? visible[index - 1]);
            }}>Quitar</button>
          </div>}
        </li>;
      })}</ol> : <p>Automático por destino</p>}
      {editing && <>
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
          <div className="grid min-w-0 items-end gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
            <label className="grid min-w-0 gap-2">Selección manual por MTPE
              <input ref={search} value={query} readOnly={pending} className={blockInput}
                aria-invalid={queryError ? true : undefined} aria-describedby={queryError ? `${id}-error` : undefined}
                onBlur={() => { if (query) setQueryError(validateQuery()); }} onChange={(event) => {
                  setQuery(event.target.value);
                  setQueryError("");
                  setResult(undefined);
                  setLoadError(false);
                }} />
            </label>
            <button type="submit" className={control} disabled={pending}>{loadError ? "Reintentar" : "Buscar"}</button>
          </div>
          {queryError && <p id={`${id}-error`} className="text-cms-danger">{queryError}</p>}
          {loadError && <p role="alert">No se pudo cargar esta sección</p>}
          {pending && <p role="status">Cargando</p>}
          {result === null && <p role="status">No encontramos programas. Prueba otra búsqueda</p>}
          {result && (programs.some(({ id }) => id === result.id) ? <p role="status">Este programa ya está relacionado</p> :
            <button type="button" className={`${control} wrap-anywhere md:justify-self-start`} onClick={() => {
              stage([...programs, result]);
              setQuery("");
              setResult(undefined);
              focusRow(result);
            }}>Añadir {formatMtpe(result.mtpeCode)} · {result.title}</button>)}
        </form>
        <button type="button" className={`${control} md:justify-self-start`} disabled={!editing.isDirty("related")}
          onClick={() => editing.save("related")}>Guardar cambios</button>
      </>}
    </fieldset>
    <fieldset data-editor-group="notesConditions" tabIndex={-1} className="grid min-w-0 gap-2">
      {editing ? <>
        <BlockField label="Condiciones" value={conditions} multiline readOnly={editing.blocked} change={(value) => {
          setConditions(value);
          editing.stage("notesConditions", { value: value.trim() || null });
        }} />
        <button type="button" className={`${control} md:justify-self-start`} disabled={editing.blocked || !editing.isDirty("notesConditions")}
          onClick={() => editing.save("notesConditions")}>Guardar cambios</button>
      </> : <>
        <legend className="font-semibold">Condiciones</legend>
        <p className="whitespace-pre-wrap wrap-anywhere">{data.conditions || "Sin datos"}</p>
      </>}
    </fieldset>
  </>;
}
