import { useState } from "react";
import type { getProgramForEditor } from "../../../../../lib/content/editor";
const fields = [
  ["title", "Título"], ["days", "Días", 1], ["nights", "Noches", 0],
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
export default function General({ data, catalogs = [], changed, blocked, cruiseError }: {
  data: GeneralData; catalogs?: Catalogs; changed?: () => void; blocked?: boolean; cruiseError?: string;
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
          pattern={key === "title" ? ".*\\S.*" : undefined} type={min === undefined ? "text" : "number"} min={min} max={min === undefined ? undefined : 2147483647} />
      </label>)}
      {selects.map(([key, label], index) => <label key={key} className="grid gap-2">{label}
        <select className={input} name={key} defaultValue={data[key] ?? ""} aria-invalid={key === "cruiseLineId" && !!cruiseError || undefined}
          aria-describedby={key === "cruiseLineId" && cruiseError ? "error-naviera" : undefined}><option value="">Sin datos</option>
          {catalogs[index]?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        {key === "cruiseLineId" && cruiseError && <span id="error-naviera" role="alert" className="text-cms-danger">{cruiseError}</span>}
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
