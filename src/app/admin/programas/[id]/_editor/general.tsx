import { useState } from "react";
import type { getProgramForEditor } from "../../../../../lib/content/editor";
import { safeHttpsUrl } from "../../../../../lib/content/format";
import { addDays } from "../../../../../lib/content/time";
import OrderedSelection, { type Selection } from "./ordered-selection";
const requiredFields = [["title", "Título"], ["days", "Días", 1], ["nights", "Noches", 0]] as const;
const optionalFields = [
  ["newBadgeLabel", "Texto del distintivo"], ["newBadgeEndsOn", "Vigente hasta"],
] as const;
const descriptionLabel = "Enlace al descriptivo";
const linkFields = [["bookingUrl", "Enlace de reserva"], ["descriptionUrl", descriptionLabel], ["reelUrl", "Enlace del reel"]] as const;
const fields = [
  ...requiredFields,
  ["airRoute", "Ruta aérea"], ["flightLabel", "Etiqueta de vuelo"], ...linkFields,
  ["reelCaption", "Texto del reel"], ["relatedSubtitle", "Subtítulo de relacionados"],
] as const;
const badgeEnabledLabel = "Activar distintivo Nuevo";
const descriptionHelp = "Se usa también para el enlace «Ver descriptivo» en la portada pública.";
const flags = [["newBadgeEnabled", badgeEnabledLabel], ["useGlobalConditions", "Usar condiciones globales"]] as const;
const badgeLabelLimit = 30;
const badgeDateMin = "2000-01-01";
const badgeDateMax = "2100-12-31";
const selects = [["destinationId", "Destino", "destination"], ["categoryId", "Categoría", "category"], ["cruiseLineId", "Naviera", "cruiseLine"]] as const;
export const collections = [["countries", "Países"], ["airlines", "Aerolíneas"]] as const;
export const orderedCollections = [["zones", "Zonas"], ["cardPromotions", "Promociones de tarjeta"]] as const;
type Loaded = NonNullable<Awaited<ReturnType<typeof getProgramForEditor>>>;
export type GeneralData = Pick<Loaded["program"], (typeof fields)[number][0] | (typeof selects)[number][0] |
  "id" | "mtpeCode" | "state" | "version" | "origin" | "cities" | "legalNotice" | (typeof flags)[number][0] |
  (typeof optionalFields)[number][0]> &
  Pick<Loaded, (typeof selects)[number][2] | (typeof collections)[number][0] | (typeof orderedCollections)[number][0]>;
export type Catalogs = Partial<Record<(typeof selects)[number][2] | (typeof collections)[number][0] |
  (typeof orderedCollections)[number][0] | "origins", Selection[]>>;
export const control = "min-h-11 min-w-11 rounded-lg border border-cms-border px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";
const input = `${control} w-full bg-cms-surface`;
const maxInteger = 2_147_483_647;
export type GeneralErrors = Partial<Record<string, string>>;

export function validateGeneralField(name: string, value: FormDataEntryValue | null, badInput = false) {
  if (badInput) return "Introduce un valor válido";
  const required = requiredFields.find(([key]) => key === name);
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return required ? "Completa este campo" : undefined;
  const min = required?.[2];
  if (min !== undefined) {
    const number = Number(text);
    if (!Number.isInteger(number) || number < min || number > maxInteger) {
      return `Introduce un número entero entre ${min} y ${maxInteger}`;
    }
  }
  if (name === "newBadgeLabel" && text.length > badgeLabelLimit) return `Usa como máximo ${badgeLabelLimit} caracteres`;
  if (name === "newBadgeEndsOn" && (!/^\d{4}-\d{2}-\d{2}$/.test(text) || text < badgeDateMin || text > badgeDateMax || addDays(text, 0) !== text)) {
    return "Introduce una fecha válida entre 2000 y 2100";
  }
  if (linkFields.some(([field]) => field === name) && !safeHttpsUrl(text)) return "Introduce un enlace HTTPS válido";
}

export function validateGeneral(data: FormData, badInputs: string[]) {
  const errors: GeneralErrors = {};
  for (const [name] of [...requiredFields, ...optionalFields, ...linkFields]) {
    const error = validateGeneralField(name, data.get(name), badInputs.includes(name));
    if (error) errors[name] = error;
  }
  return errors;
}

export default function General({ data, catalogs = {}, changed, changedCollection, blocked, errors = {} }: {
  data: GeneralData; catalogs?: Catalogs; changed?: () => void; blocked?: boolean; errors?: GeneralErrors;
  changedCollection?: (name: (typeof orderedCollections)[number][0]) => void;
}) {
  const [cities, setCities] = useState(data.cities);
  const focus = (index: number) => requestAnimationFrame(() => document.getElementById(`ciudad-${index}`)?.focus());
  const move = (index: number, offset: number) => {
    const next = [...cities];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setCities(next);
    changed?.();
    focus(index + offset);
  };
  if (!changed) return <dl className="grid gap-2 md:grid-cols-2">
    {[...fields.map(([key, label]) => [label, data[key]]), ["Destino", data.destination],
      ["Categoría", data.category ?? (data.cruiseLineId ? "Crucero" : "Circuito")], ["Naviera", data.cruiseLine],
      ["Origen", data.origin], ["Ciudades", data.cities.join(" · ")],
      ["Aviso legal", data.legalNotice], ...flags.map(([key, label]) => [label, data[key] ? "Sí" : "No"]),
      ...optionalFields.map(([key, label]) => [label, key === "newBadgeLabel" && data.newBadgeEnabled ? data[key] || "NUEVO" : data[key]]),
      ...[...orderedCollections, ...collections].map(([key, label]) => [label, data[key].map(({ name }) => name).join(" · ")])].map(([label, value]) =>
      <div key={label} className="wrap-anywhere"><dt className="font-semibold">{label}</dt><dd>{value === "" ? "Sin datos" : value ?? "Sin datos"}
        {label === descriptionLabel && <p className="text-sm">{descriptionHelp}</p>}</dd></div>)}
  </dl>;
  return <>
    <div className="grid gap-2 md:grid-cols-2">
      {[...fields, ...optionalFields].map(([key, label, min]) => {
        const date = key === "newBadgeEndsOn";
        const describedBy = [errors[key] && `error-${key}`, key === "descriptionUrl" && "help-descriptionUrl"].filter(Boolean).join(" ");
        return <div key={key} className="grid gap-2">
          <label className="grid gap-2">{label}
            <input className={input} name={key} defaultValue={data[key] ?? ""} required={requiredFields.some(([field]) => field === key)}
              type={date ? "date" : min === undefined ? "text" : "number"} min={date ? badgeDateMin : min}
              max={date ? badgeDateMax : min === undefined ? undefined : maxInteger}
              maxLength={key === "newBadgeLabel" ? badgeLabelLimit : undefined} placeholder={key === "newBadgeLabel" ? "NUEVO" : undefined}
              aria-invalid={errors[key] ? true : undefined} aria-describedby={describedBy || undefined} />
          </label>
          {errors[key] && <span id={`error-${key}`} className="text-cms-danger">{errors[key]}</span>}
          {key === "descriptionUrl" && <p id="help-descriptionUrl" className="text-sm">{descriptionHelp}</p>}
        </div>;
      })}
      {selects.map(([key, label, source]) => <label key={key} className="grid gap-2">{label}
        <select className={input} name={key} defaultValue={data[key] ?? ""} aria-invalid={errors[key] ? true : undefined}
          aria-describedby={errors[key] ? `error-${key}` : undefined}>
          <option value="">{key === "categoryId" ? "Automática (Crucero o Circuito)" : "Sin datos"}</option>
          {catalogs[source]?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        {errors[key] && <span id={`error-${key}`} className="text-cms-danger">{errors[key]}</span>}
      </label>)}
      <label className="grid gap-2">Origen<input name="origin" list="origenes" className={input} defaultValue={data.origin ?? ""} /></label>
      <datalist id="origenes">{catalogs.origins?.map(({ id, name }) => <option key={id} value={name} />)}</datalist>
      <label className="grid gap-2">Aviso legal<textarea name="legalNotice" className={input} rows={3} defaultValue={data.legalNotice ?? ""} /></label>
      {flags.map(([key, label]) => <label key={key} className="inline-flex min-h-11 min-w-11 items-center gap-2">
        <input name={key} type="hidden" value="off" />
        <input name={key} type="checkbox" defaultChecked={data[key]}
          className="focus-visible:outline-2 focus-visible:outline-cms-focus" />{label}
      </label>)}
    </div>
    <fieldset className="grid gap-2"><legend className="font-semibold">Ciudades</legend>
      {cities.map((city, index) => <div key={index} className="grid gap-2 md:flex">
        <input id={`ciudad-${index}`} aria-label={`Ciudad ${index + 1}`} name="cities" className={input} value={city}
          onChange={(event) => setCities(cities.map((name, position) => position === index ? event.target.value : name))} />
        {([-1, 1] as const).map((offset) => <button key={offset} type="button" className={control}
          aria-label={`${offset < 0 ? "Subir" : "Bajar"} ciudad ${index + 1}`}
          disabled={index + offset < 0 || index + offset >= cities.length} onClick={() => move(index, offset)}>{offset < 0 ? "Subir" : "Bajar"}</button>)}
        <button type="button" className={control} aria-label={`Quitar ciudad ${index + 1}`}
          onClick={() => { setCities(cities.filter((_, position) => position !== index)); changed(); focus(Math.min(index, cities.length - 2)); }}>Quitar</button>
      </div>)}
      <button type="button" id="ciudad--1" className={control} onClick={() => { setCities([...cities, ""]); changed(); focus(cities.length); }}>Añadir ciudad</button>
    </fieldset>
    {orderedCollections.map(([key, label]) => {
      const options = catalogs[key];
      return options ? <div key={key} className="grid gap-2">
        <OrderedSelection label={label} selected={data[key]} options={options} name={key} blocked={blocked}
          changed={() => changedCollection?.(key)} />
        <button className={control} name="group" value={key} formNoValidate disabled={blocked}>Guardar cambios</button>
      </div> : <p key={key}>{label} · {data[key].map(({ name }) => name).join(" · ") || "Sin datos"}</p>;
    })}
    {collections.map(([key, label]) => <fieldset key={key} className="grid gap-2">
      <legend className="font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">{catalogs[key]?.map(({ id, name }) =>
        <label key={id} className="inline-flex min-h-11 min-w-11 items-center gap-2"><input type="checkbox" name={key}
          value={id} defaultChecked={data[key].some((item) => item.id === id)} className="focus-visible:outline-2 focus-visible:outline-cms-focus" />{name}</label>)}</div>
      <button className={control} name="group" value={key} formNoValidate disabled={blocked}>Guardar cambios</button>
    </fieldset>)}
  </>;
}
