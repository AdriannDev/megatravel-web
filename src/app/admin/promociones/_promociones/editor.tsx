"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import type { Confirmation } from "../../../../lib/content/delete";
import type { listPromotions } from "../../../../lib/content/promotions";
import { isReservedPromotion } from "../../../../lib/content/public-catalog-params";
import { confirmDelete, previewDelete } from "../../programas/actions";
import { upsertPromotion } from "../actions";

type Promotion = Awaited<ReturnType<typeof listPromotions>>[number];
type Removal = { kind: "delete"; item: Promotion; preview: Confirmation | "loading" | null; error?: string };
type Operation = Removal | { kind: "save"; item: Promotion | null; error?: string };

const styles = { estandar: "Estándar", flash_sale: "Flash Sale", cinta: "Cinta" } satisfies Record<Promotion["style"], string>;
const swatches = { estandar: "rounded-full", flash_sale: "-skew-x-12 rounded-sm", cinta: "[clip-path:polygon(0_0,70%_0,100%_50%,70%_100%,0_100%)]" };
const control = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";
const field = `${control} w-full border border-cms-border bg-cms-surface`;
const loadFailure = "No se pudo cargar esta sección";
const writeFailure = "No pudimos confirmar el cambio. Revisa los datos actuales antes de reintentar.";
const saveConflict = "Los datos cambiaron. Revisa la versión actual antes de guardar.";
const deleteConflict = "Los datos cambiaron. Revisa la versión actual antes de eliminar.";
const errors = {
  conflict: "Esta promoción está en uso en una o más salidas. Quita su asignación antes de eliminarla.",
  forbidden: "Tu rol no permite realizar esta acción.",
  validation: "Revisa los campos indicados antes de guardar.",
};

function PromotionFields({ item }: { item: Promotion | null }) {
  const [startsOn, setStartsOn] = useState(item?.startsOn ?? "");
  const [invalid, setInvalid] = useState<Record<string, string>>({});
  const messages: Record<string, string> = {
    name: "Escribe un nombre interno.", label: "Escribe una etiqueta.", color: "Introduce un color con el formato #RRGGBB.",
    startsOn: "Elige una fecha válida.", endsOn: "Elige una fecha igual o posterior a la de inicio.",
  };
  function validate(event: FormEvent<HTMLDivElement>) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.name === "label") {
      input.setCustomValidity(isReservedPromotion(input.value) ? "«Nuevo» y «Activas» son etiquetas reservadas." : "");
    }
    if (event.type !== "input" || invalid[input.name]) {
      const message = input.validity.customError ? input.validationMessage : messages[input.name];
      setInvalid((current) => ({ ...current, [input.name]: input.validity.valid ? "" : message }));
    }
  }
  return (
    <div className="grid gap-2" onBlur={validate} onInvalid={validate} onInput={validate}>
      {([
        { name: "name", label: "Nombre interno", defaultValue: item?.name, pattern: ".*\\S.*" },
        { name: "label", label: "Etiqueta", defaultValue: item?.label, pattern: ".*\\S.*" },
        { name: "color", label: "Color", defaultValue: item?.color, pattern: "#[0-9A-Fa-f]{6}", placeholder: "#RRGGBB" },
        { name: "startsOn", label: "Desde", type: "date", value: startsOn, onChange: (event: FormEvent<HTMLInputElement>) => setStartsOn(event.currentTarget.value) },
        { name: "endsOn", label: "Hasta", type: "date", defaultValue: item?.endsOn ?? undefined, min: startsOn || undefined },
      ]).map(({ name, label, ...props }) => (
        <div key={name}>
          <label htmlFor={`promotion-${name}`}>{label}</label>
          <input id={`promotion-${name}`} name={name} className={field} required={props.type !== "date"} {...props}
            aria-invalid={!!invalid[name] || undefined} aria-describedby={invalid[name] ? `promotion-error-${name}` : undefined} />
          {invalid[name] && <p id={`promotion-error-${name}`} role="alert" className="text-sm text-cms-danger">{invalid[name]}</p>}
        </div>
      ))}
      <label htmlFor="promotion-style">Estilo</label>
      <select id="promotion-style" name="style" className={field} defaultValue={item?.style ?? "estandar"}>
        {Object.entries(styles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}

export default function PromotionEditor({ items, canWrite, canDelete }: {
  items: Promotion[] | null; canWrite: boolean; canDelete: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState("");
  const removal = operation?.kind === "delete" ? operation : null;
  const confirmation = removal?.preview === "loading" ? null : removal?.preview;
  const blockedSave = [saveConflict, writeFailure, errors.forbidden].includes(operation?.error ?? "");

  useEffect(() => {
    if (!operation || !dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    dialog.current.querySelector<HTMLElement>(operation.kind === "delete" ? "[data-cancel]" : "input")?.focus();
  }, [operation]);

  function close(removed = false) {
    dialog.current?.close();
    (removed ? document.getElementById("titulo-promociones") : trigger.current)?.focus();
    setOperation(null);
  }

  async function loadPreview(next: Removal) {
    setOperation(next);
    const result = await previewDelete("promotion", next.item.id).catch(() => null);
    setOperation((current) => {
      if (current !== next) return current;
      if (!result) return { ...next, preview: null, error: loadFailure };
      if ("error" in result) return { ...next, preview: null, error: errors[result.error] };
      return { ...next, preview: result };
    });
  }

  function open(next: Operation, button: HTMLButtonElement) {
    trigger.current = button;
    setNotice("");
    if (next.kind === "delete") void loadPreview(next);
    else setOperation(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!operation || pending) return;
    if (operation.kind === "delete") {
      if (!canDelete || !confirmation) return;
      startTransition(async () => {
        const result = await confirmDelete("promotion", operation.item.id, confirmation).catch(() => null);
        if (!result || "error" in result) {
          if (result?.error === "conflict") {
            await loadPreview({ ...operation, preview: "loading", error: deleteConflict });
            router.refresh();
          } else {
            setOperation({ ...operation, preview: null, error: result ? errors[result.error] : writeFailure });
          }
          return;
        }
        close(true);
        setNotice("Promoción eliminada");
        router.refresh();
      });
      return;
    }
    if (!canWrite || blockedSave) return;
    const form = new FormData(event.currentTarget);
    const data = {
      name: String(form.get("name") ?? "").trim(),
      label: String(form.get("label") ?? "").trim(), color: form.get("color"), style: form.get("style"),
      startsOn: form.get("startsOn") || null, endsOn: form.get("endsOn") || null,
    };
    startTransition(async () => {
      const result = await upsertPromotion(operation.item?.id ?? null, data, operation.item?.version).catch(() => null);
      if (!result || "error" in result) {
        const error = !result ? writeFailure : result.error === "conflict" ? saveConflict : errors[result.error];
        setOperation({ ...operation, error });
        if (result?.error === "conflict") router.refresh();
        return;
      }
      close();
      setNotice("Promoción guardada");
      router.refresh();
    });
  }

  return (
    <section aria-label="Listado de promociones" className="grid gap-4">
      {!canWrite && <p className="text-sm text-cms-muted">Solo lectura</p>}
      {items && canWrite && <button type="button" className={`${control} justify-self-start bg-cms-primary text-cms-on-primary`}
        onClick={(event) => open({ kind: "save", item: null }, event.currentTarget)}>Crear promoción</button>}
      {!items ? <div className="rounded-lg bg-cms-surface p-4">
        <p role="alert">{loadFailure}</p>
        <button type="button" className={control} disabled={pending} onClick={() => startTransition(() => router.refresh())}>{pending ? "Cargando" : "Reintentar"}</button>
      </div> : !items.length ? <p role="status">Aún no hay promociones.</p> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((item) => <li key={item.id} className="grid min-w-0 gap-2 rounded-lg border border-cms-border bg-cms-surface p-4">
            <h2 className="font-semibold wrap-anywhere">{item.label}</h2>
            <p className="text-sm wrap-anywhere">Nombre interno · {item.name}</p>
            <p className="inline-flex w-fit items-center gap-2 rounded-lg border border-cms-border bg-cms-page px-2 text-sm font-semibold">
              <span aria-hidden="true" className={`size-4 border border-cms-border ${swatches[item.style]}`} style={{ backgroundColor: item.color }} />
              {styles[item.style]}
            </p>
            <p className="text-sm text-cms-muted">{item.startsOn && item.endsOn ? `${item.startsOn} a ${item.endsOn}`
              : item.startsOn ? `Desde ${item.startsOn}` : item.endsOn ? `Hasta ${item.endsOn}` : "Sin límite de vigencia"}</p>
            {(canWrite || canDelete) && <div className="flex flex-wrap gap-2">
              {canWrite && <button type="button" className={control} aria-label={`Editar ${item.label}`}
                onClick={(event) => open({ kind: "save", item }, event.currentTarget)}>Editar</button>}
              {canDelete && <button type="button" className={`${control} text-cms-danger`} aria-label={`Eliminar ${item.label}`}
                onClick={(event) => open({ kind: "delete", item, preview: "loading" }, event.currentTarget)}>Eliminar</button>}
            </div>}
          </li>)}
        </ul>
      )}
      <p role="status" className="text-cms-success">{notice}</p>
      {operation && <dialog ref={dialog} aria-labelledby="promotion-operation" className="m-auto w-full max-w-md overflow-y-auto rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink backdrop:bg-cms-ink/40"
        onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
        <form onSubmit={submit} className="grid gap-4">
          <h2 id="promotion-operation" className="text-xl font-semibold wrap-anywhere">
            {removal ? `Eliminar ${removal.item.label}` : operation.item ? `Editar ${operation.item.label}` : "Crear promoción"}</h2>
          {removal ? <div>
            <p>Esta eliminación es permanente</p>
            {removal.preview === "loading" && <p role="status">Cargando</p>}
            {confirmation && <p>Promociones · {confirmation.counts.promotions}</p>}
          </div> : <PromotionFields item={operation.item} />}
          {operation.error && <p role="alert" className="text-cms-danger">{operation.error}</p>}
          {operation.error === writeFailure && <button type="button" className={`${control} justify-self-start`}
            onClick={() => { close(); router.refresh(); }}>Ver datos actuales</button>}
          <div className="flex flex-wrap gap-2">
            <button type="button" data-cancel className={control} disabled={pending} onClick={() => close()}>Cancelar</button>
            <button type="submit" className={`${control} ${removal ? "bg-cms-danger text-cms-on-danger" : "bg-cms-primary text-cms-on-primary"} disabled:opacity-60`}
              disabled={pending || (removal ? !confirmation : blockedSave)}>
              {removal ? (pending ? "Eliminando…" : "Eliminar") : (pending ? "Guardando…" : "Guardar")}
            </button>
            {removal && removal.preview === null && removal.error !== errors.forbidden && removal.error !== writeFailure && <button type="button" className={control} disabled={pending}
              onClick={() => void loadPreview({ ...removal, preview: "loading", error: undefined })}>Reintentar</button>}
          </div>
        </form>
      </dialog>}
    </section>
  );
}
