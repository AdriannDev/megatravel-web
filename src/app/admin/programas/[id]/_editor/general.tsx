import { useState } from "react";
import type { getProgramForEditor } from "../../../../../lib/content/editor";
const requiredFields = [["title", "Título"], ["days", "Días", 1], ["nights", "Noches", 0]] as const;
const fields = [
  ...requiredFields,
  ["airRoute", "Ruta aérea"], ["flightLabel", "Etiqueta de vuelo"], ["featuredLabel", "Etiqueta destacada"],
  ["meganetUrl", "Enlace Meganet"], ["cafeUrl", "Enlace Café Megatravel"],
] as const;
const selects = [["zoneId", "Destino", "zone"], ["cruiseLineId", "Naviera", "cruiseLine"]] as const;
export const collections = [["countries", "Países"], ["categories", "Categorías"], ["airlines", "Aerolíneas"]] as const;
type Loaded = NonNullable<Awaited<ReturnType<typeof getProgramForEditor>>>;
export type GeneralData = Pick<Loaded["program"], (typeof fields)[number][0] | (typeof selects)[number][0] |
  "id" | "mtpeCode" | "state" | "version" | "origin" | "cities"> & Pick<Loaded, "zone" | "cruiseLine" | (typeof collections)[number][0]>;
export type Catalogs = { id: string; name: string }[][];
export const control = "min-h-11 min-w-11 rounded-lg border border-cms-border px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";
const input = `${control} w-full bg-cms-surface`;
const maxInteger = 2_147_483_647;
export type GeneralErrors = Partial<Record<string, string>>;

export function validateGeneralField(name: string, value: FormDataEntryValue | null) {
  const field = requiredFields.find(([key]) => key === name);
  if (!field) return;
  if (typeof value !== "string" || !value.trim()) return "Completa este campo";
  const min = field[2];
  const number = Number(value);
  if (min !== undefined && (!Number.isInteger(number) || number < min || number > maxInteger)) {
    return `Introduce un número entero entre ${min} y ${maxInteger}`;
  }
}

export function validateGeneral(data: FormData) {
  const errors: GeneralErrors = {};
  for (const [name] of requiredFields) {
    const error = validateGeneralField(name, data.get(name));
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
      ...collections.map(([key, label]) => [label, data[key].map(({ name }) => name).join(" · ")])].map(([label, value]) =>
      <div key={label} className="wrap-anywhere"><dt className="font-semibold">{label}</dt><dd>{value === "" || value === null ? "Sin datos" : value}</dd></div>)}
  </dl>;
  return <>
    <div className="grid gap-2 md:grid-cols-2">
      {fields.map(([key, label, min]) => <label key={key} className="grid gap-2">{label}
        <input className={input} name={key} defaultValue={data[key] ?? ""} required={key === "title" || min !== undefined}
          type={min === undefined ? "text" : "number"} min={min} max={min === undefined ? undefined : maxInteger}
          aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? `error-${key}` : undefined} />
        {errors[key] && <span id={`error-${key}`} className="text-cms-danger">{errors[key]}</span>}
      </label>)}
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
