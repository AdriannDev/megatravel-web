import { useState } from "react";
import type { getProgramForEditor } from "../../../../../lib/content/editor";
import { addDays } from "../../../../../lib/content/time";
const requiredFields = [["title", "Título"], ["days", "Días", 1], ["nights", "Noches", 0]] as const;
const optionalFields = [
  ["newBadgeLabel", "Texto del distintivo"], ["newBadgeEndsOn", "Vigente hasta"], ["featuredPriority", "Prioridad en Destacados", 1],
] as const;
const cafeLabel = "Enlace Café Megatravel";
const fields = [
  ...requiredFields,
  ["airRoute", "Ruta aérea"], ["flightLabel", "Etiqueta de vuelo"], ["featuredLabel", "Etiqueta destacada"],
  ["meganetUrl", "Enlace Meganet"], ["cafeUrl", cafeLabel],
] as const;
const badgeEnabledLabel = "Activar distintivo Nuevo";
const cafeHelp = "Se usa también para el enlace «Ver descriptivo» en la portada pública.";
const badgeLabelLimit = 30;
const badgeDateMin = "2000-01-01";
const badgeDateMax = "2100-12-31";
const selects = [["zoneId", "Destino", "zone"], ["cruiseLineId", "Naviera", "cruiseLine"]] as const;
export const collections = [["countries", "Países"], ["categories", "Categorías"], ["airlines", "Aerolíneas"]] as const;
type Loaded = NonNullable<Awaited<ReturnType<typeof getProgramForEditor>>>;
export type GeneralData = Pick<Loaded["program"], (typeof fields)[number][0] | (typeof selects)[number][0] |
  "id" | "mtpeCode" | "state" | "version" | "origin" | "cities"> & Pick<Loaded, "zone" | "cruiseLine" | (typeof collections)[number][0]> &
  Partial<Pick<Loaded["program"], "newBadgeEnabled" | (typeof optionalFields)[number][0]>>;
export type Catalogs = { id: string; name: string }[][];
export const control = "min-h-11 min-w-11 rounded-lg border border-cms-border px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";
const input = `${control} w-full bg-cms-surface`;
const maxInteger = 2_147_483_647;
export type GeneralErrors = Partial<Record<string, string>>;

export function validateGeneralField(name: string, value: FormDataEntryValue | null, badInput = false) {
  if (badInput) return "Introduce un valor válido";
  const required = requiredFields.find(([key]) => key === name);
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return required ? "Completa este campo" : undefined;
  const min = name === "featuredPriority" ? 1 : required?.[2];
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
}

export function validateGeneral(data: FormData, badInputs: string[]) {
  const errors: GeneralErrors = {};
  for (const [name] of [...requiredFields, ...optionalFields]) {
    const error = validateGeneralField(name, data.get(name), badInputs.includes(name));
    if (error) errors[name] = error;
  }
  return errors;
}

export default function General({ data, catalogs = [], changed, blocked, errors = {} }: {
  data: GeneralData; catalogs?: Catalogs; changed?: () => void; blocked?: boolean; errors?: GeneralErrors;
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
    {[...fields.map(([key, label]) => [label, data[key]]), ["Destino", data.zone], ["Naviera", data.cruiseLine],
      ["Origen", data.origin], ["Ciudades", data.cities.join(" · ")],
      [badgeEnabledLabel, data.newBadgeEnabled ? "Sí" : "No"],
      ...optionalFields.map(([key, label]) => [label, key === "newBadgeLabel" && data.newBadgeEnabled ? data[key] || "NUEVO" : data[key]]),
      ...collections.map(([key, label]) => [label, data[key].map(({ name }) => name).join(" · ")])].map(([label, value]) =>
      <div key={label} className="wrap-anywhere"><dt className="font-semibold">{label}</dt><dd>{value === "" ? "Sin datos" : value ?? "Sin datos"}
        {label === cafeLabel && <p className="text-sm">{cafeHelp}</p>}</dd></div>)}
  </dl>;
  return <>
    <div className="grid gap-2 md:grid-cols-2">
      {[...fields, ["newBadgeEnabled", badgeEnabledLabel] as const, ...optionalFields].map(([key, label, min]) => {
        if (key === "newBadgeEnabled") return <label key={key} className="inline-flex min-h-11 min-w-11 items-center gap-2">
          <input name={key} type="hidden" value="off" />
          <input name={key} type="checkbox" defaultChecked={data[key]}
            className="focus-visible:outline-2 focus-visible:outline-cms-focus" />{label}
        </label>;
        const date = key === "newBadgeEndsOn";
        const describedBy = [errors[key] && `error-${key}`, key === "cafeUrl" && "help-cafeUrl"].filter(Boolean).join(" ");
        return <div key={key} className="grid gap-2">
          <label className="grid gap-2">{label}
            <input className={input} name={key} defaultValue={data[key] ?? ""} required={requiredFields.some(([field]) => field === key)}
              type={date ? "date" : min === undefined ? "text" : "number"} min={date ? badgeDateMin : min}
              max={date ? badgeDateMax : min === undefined ? undefined : maxInteger}
              maxLength={key === "newBadgeLabel" ? badgeLabelLimit : undefined} placeholder={key === "newBadgeLabel" ? "NUEVO" : undefined}
              aria-invalid={errors[key] ? true : undefined} aria-describedby={describedBy || undefined} />
          </label>
          {errors[key] && <span id={`error-${key}`} className="text-cms-danger">{errors[key]}</span>}
          {key === "cafeUrl" && <p id="help-cafeUrl" className="text-sm">{cafeHelp}</p>}
        </div>;
      })}
      {selects.map(([key, label], index) => <label key={key} className="grid gap-2">{label}
        <select className={input} name={key} defaultValue={data[key] ?? ""} aria-invalid={errors[key] ? true : undefined}
          aria-describedby={errors[key] ? `error-${key}` : undefined}><option value="">Sin datos</option>
          {catalogs[index]?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        {errors[key] && <span id={`error-${key}`} className="text-cms-danger">{errors[key]}</span>}
      </label>)}
      <label className="grid gap-2">Origen<input name="origin" list="origenes" className={input} defaultValue={data.origin ?? ""} /></label>
      <datalist id="origenes">{catalogs[2]?.map(({ id, name }) => <option key={id} value={name} />)}</datalist>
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
    {collections.map(([key, label], index) => <fieldset key={key} className="grid gap-2">
      <legend className="font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">{catalogs[index + 3]?.map(({ id, name }) =>
        <label key={id} className="inline-flex min-h-11 min-w-11 items-center gap-2"><input type="checkbox" name={key}
          value={id} defaultChecked={data[key].some((item) => item.id === id)} className="focus-visible:outline-2 focus-visible:outline-cms-focus" />{name}</label>)}</div>
      <button className={control} name="group" value={key} formNoValidate disabled={blocked}>Guardar cambios</button>
    </fieldset>)}
  </>;
}
