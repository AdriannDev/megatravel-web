import { ChevronLeft, Plane, Plus, RotateCcw, X } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import type { getProgramForEditor } from "../../../../../lib/content/editor";
import { safeHttpsUrl } from "../../../../../lib/content/format";
import { addDays } from "../../../../../lib/content/time";
import { SafeImage } from "../../../_ui/safe-image";
import { AdminDialog } from "../../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field as fieldClass } from "../../../_ui/styles";
import type { BlockEditing, TemplateTarget } from "./editor";
import { flagEmoji } from "../../_programas/card";
import OrderedSelection, { type Selection } from "./ordered-selection";

export function RestoreButton({ editing, target, label, dirty, onRestored }: {
  editing: BlockEditing; target: TemplateTarget; label: string; dirty: boolean; onRestored: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const legal = target === "legalNotice";
  const action = legal ? "Usar aviso legal global" : "Restaurar plantilla global";
  const effect = legal ? "Se eliminará el aviso de este programa y se mostrará el aviso global." :
    target === "conditions" ? "El programa usará las condiciones globales. Las condiciones propias guardadas seguirán disponibles." :
    "Se reemplazarán estas notas por una copia de la plantilla global vigente.";
  return <>
    <button type="button" aria-disabled={editing.blocked || busy} aria-label={legal ? action : `${action} de ${label}`}
      className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-bold text-mt-blue hover:bg-mt-blue-soft aria-disabled:opacity-50"
      onClick={() => { if (!editing.blocked && !busy) setOpen(true); }}><RotateCcw className="size-3.5" aria-hidden="true" />{action}</button>
    {(open || busy) && <AdminDialog alert title={legal ? "¿Usar aviso legal global?" : `¿Restaurar ${label}?`}
      description={effect} busy={busy} onClose={() => setOpen(false)} footer={<>
        <button type="button" data-initial-focus disabled={busy} className={buttonSecondary} onClick={() => setOpen(false)}>Cancelar</button>
        <button type="button" className={buttonPrimary} disabled={busy} onClick={() => start(async () => {
          if (await editing.restore?.(target)) onRestored();
          setOpen(false);
        })}>{busy ? "Guardando…" : legal ? "Usar aviso global" : "Restaurar"}</button>
      </>}>
      {dirty && <p className="text-sm font-semibold text-mt-orange-ink">Se sustituirán los cambios sin guardar de este grupo.</p>}
      <span className="sr-only" role="status">{busy && "Guardando…"}</span>
    </AdminDialog>}
  </>;
}

const requiredFields = [["title", "Nombre del programa"], ["days", "Días", 1], ["nights", "Noches", 0]] as const;
const optionalFields = [
  ["newBadgeLabel", "Texto del distintivo"], ["newBadgeEndsOn", "Vigente hasta"],
] as const;
const descriptionLabel = "Enlace al descriptivo";
const reelFields = [["reelUrl", "Enlace del reel"], ["reelCaption", "Texto del reel"]] as const;
const linkFields = [["bookingUrl", "Enlace de reserva"], ["descriptionUrl", descriptionLabel], reelFields[0]] as const;
const flightLabels = ["Vuelo incluido", "Vuelo no incluido"] as const;
const fields = [...requiredFields, ["destination", "Destino"], ["airRoute", "Ruta aérea"], ...linkFields.slice(0, 2), ...reelFields, ["relatedSubtitle", "Subtítulo de relacionados"]] as const;
const badgeEnabledLabel = "Activar distintivo Nuevo";
const descriptionHelp = "Se usa también para el enlace «Ver descriptivo» en la portada pública.";
const flags = [["newBadgeEnabled", badgeEnabledLabel]] as const;
const badgeLabelLimit = 30;
const badgeDateMin = "2000-01-01";
const badgeDateMax = "2100-12-31";
const selects = [["cruiseLineId", "Naviera", "cruiseLine"]] as const;
export const collections = [["countries", "Países"], ["airlines", "Aerolíneas"]] as const;
export const orderedCollections = [["zones", "Zonas"], ["cardPromotions", "Promociones destacadas en la tarjeta"]] as const;
/** Fields of the general form shown in section 3 (`media-resources`), associated with the form by `form="editor-general"`. */
export const mediaFields = reelFields.map(([key]) => key);
/** Fields of the general form shown in section 9 (`related-conditions`), also associated by `form="editor-general"`. */
const relatedFields = ["relatedSubtitle"] as const;
type Loaded = NonNullable<Awaited<ReturnType<typeof getProgramForEditor>>>;
export type GeneralData = Pick<Loaded["program"], (typeof fields)[number][0] | (typeof selects)[number][0] |
  "id" | "mtpeCode" | "state" | "version" | "origin" | "cities" | "legalNotice" | "useGlobalConditions" | (typeof flags)[number][0] |
  (typeof optionalFields)[number][0]> &
  { flightLabel: Loaded["program"]["flightLabelTyped"] } &
  Pick<Loaded, (typeof selects)[number][2] | (typeof collections)[number][0] | (typeof orderedCollections)[number][0]>;
type Country = Selection & { iso2?: string | null; cities?: string[] };
type Airline = Selection & { iata?: string | null; color?: string | null; logoBg?: string | null; logoUrl?: string | null };
export type Catalogs = Partial<Record<(typeof selects)[number][2] | (typeof orderedCollections)[number][0] | "origins", Selection[]>> &
  { countries?: Country[]; airlines?: Airline[] };
const label = "grid content-start gap-1.5 text-xs font-bold text-mt-secondary";
const chip = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-mt-border bg-white px-3 text-xs font-semibold text-mt-ink has-checked:border-mt-blue has-checked:bg-mt-blue-soft has-checked:ring-2 has-checked:ring-mt-blue-soft";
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

type Key = (typeof fields | typeof optionalFields)[number][0];
const keyed = new Map<string, readonly [Key, string, number?]>([...fields, ...optionalFields].map((entry) => [entry[0], entry]));

/** One text, number or date field of the general form; `form` associates fields rendered outside the form (section 3). */
export function TextField({ name, data, errors = {}, form, changed, className = "", wide = false }: {
  name: Key; data: GeneralData; errors?: GeneralErrors; form?: string; changed?: () => void; className?: string; wide?: boolean;
}) {
  const [key, text, min] = keyed.get(name)!;
  const date = key === "newBadgeEndsOn";
  const describedBy = [errors[key] && `error-${key}`, key === "descriptionUrl" && "help-descriptionUrl",
    key === "destination" && "help-destination"].filter(Boolean).join(" ");
  const Input = wide ? "textarea" : "input";
  return <div className={`grid content-start gap-1.5 ${className}`}>
    <label className={label}>{text}
      <Input className={fieldClass} name={key} form={form} onChange={changed} defaultValue={data[key] ?? ""}
        required={requiredFields.some(([field]) => field === key)} rows={wide ? 2 : undefined}
        type={wide ? undefined : date ? "date" : min === undefined ? "text" : "number"} min={date ? badgeDateMin : min}
        max={date ? badgeDateMax : min === undefined ? undefined : maxInteger}
        maxLength={key === "newBadgeLabel" ? badgeLabelLimit : undefined} placeholder={key === "newBadgeLabel" ? "NUEVO" : undefined}
        aria-invalid={errors[key] ? true : undefined} aria-describedby={describedBy || undefined} />
    </label>
    {errors[key] && <span id={`error-${key}`} className="text-xs font-semibold text-rose-700">{errors[key]}</span>}
    {key === "destination" && <p id="help-destination" className="text-xs text-mt-muted">Primera ciudad o país del recorrido</p>}
    {key === "descriptionUrl" && <p id="help-descriptionUrl" className="text-xs text-mt-muted">{descriptionHelp}</p>}
  </div>;
}

function Group({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return <fieldset className="grid min-w-0 gap-3 rounded-2xl border border-mt-border bg-mt-canvas p-4">
    <legend className="flex items-center gap-1.5 px-1 text-xs font-extrabold tracking-wider text-mt-blue uppercase">{icon}{title}</legend>
    {children}
  </fieldset>;
}

function Cities({ initial, suggestions, changed }: { initial: string[]; suggestions: string[]; changed: () => void }) {
  const [cities, setCities] = useState(initial);
  const [text, setText] = useState("");
  const update = (next: string[]) => { setCities(next); changed(); };
  const add = (city: string) => {
    const name = city.trim();
    if (name && !cities.some((item) => item.toLowerCase() === name.toLowerCase())) update([...cities, name]);
    setText("");
  };
  const pending = suggestions.filter((city) => !cities.includes(city)).slice(0, 8);
  return <div className="grid gap-2">
    <p className="text-xs font-bold text-mt-secondary">Ciudades ({cities.length}) · Orden de ruta</p>
    {!!cities.length && <ol className="flex flex-wrap gap-1.5">{cities.map((city, index) => <li key={city}
      className="inline-flex items-center rounded-lg border border-mt-border-strong bg-mt-blue-soft ps-3 text-xs font-semibold text-mt-ink">
      <input type="hidden" name="cities" value={city} />{city}
      {index > 0 && <button type="button" aria-label={`Mover ${city} antes`} className="grid min-h-11 min-w-9 place-items-center text-mt-secondary hover:text-mt-blue"
        onClick={() => { const next = [...cities]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; update(next); }}>
        <ChevronLeft className="size-3.5" aria-hidden="true" /></button>}
      <button type="button" aria-label={`Quitar ${city}`} className="grid min-h-11 min-w-9 place-items-center text-mt-secondary hover:text-rose-700"
        onClick={() => update(cities.filter((item) => item !== city))}><X className="size-3.5" aria-hidden="true" /></button>
    </li>)}</ol>}
    <div className="flex flex-wrap gap-2">
      <input aria-label="Nueva ciudad" value={text} placeholder="Escribe una ciudad y presiona Enter…" className={`${fieldClass} max-w-sm flex-1`}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(text); } }} />
      <button type="button" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-mt-blue-soft px-3 text-xs font-bold text-mt-blue hover:bg-mt-blue-selected" onClick={() => add(text)}>
        <Plus className="size-3.5" aria-hidden="true" />Añadir ciudad</button>
    </div>
    {!!pending.length && <div className="flex flex-wrap items-center gap-1.5 text-xs text-mt-muted"><span>Sugeridas:</span>
      {pending.map((city) => <button key={city} type="button" onClick={() => add(city)}
        className="min-h-11 rounded-lg border border-dashed border-mt-border-strong bg-white px-2.5 text-mt-secondary hover:border-mt-blue hover:text-mt-blue">+ {city}</button>)}
    </div>}
  </div>;
}

function Airline({ airline }: { airline: Airline }) {
  return <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-md text-xs font-extrabold"
    style={{ backgroundColor: airline.logoBg ?? "#f8fafc", color: airline.color ?? "#1e293b" }} aria-hidden="true">
    {airline.logoUrl ? <SafeImage src={airline.logoUrl} alt="" className="size-7 object-contain" fallbackLabel={airline.iata ?? ""} />
      : airline.iata ?? airline.name.slice(0, 2).toUpperCase()}
  </span>;
}

function ReadOnly({ data }: { data: GeneralData }) {
  return <dl className="grid gap-4 text-sm sm:grid-cols-2">
    {[...fields.filter(([key]) => ![...mediaFields, ...relatedFields].some((other) => other === key)).map(([key, text]) => [text, data[key]]),
      ["Etiqueta de vuelo", data.flightLabel ?? "Sin etiqueta"], ["Naviera", data.cruiseLine],
      ["Origen", data.origin], ["Ciudades", data.cities.join(" · ")],
      ...flags.map(([key, text]) => [text, data[key] ? "Sí" : "No"]),
      ...optionalFields.map(([key, text]) => [text, key === "newBadgeLabel" && data.newBadgeEnabled ? data[key] || "NUEVO" : data[key]]),
      ...[...orderedCollections, ...collections].map(([key, text]) => [text, data[key].map(({ name }) => name).join(" · ")])].map(([text, value]) =>
      <div key={text} className="wrap-anywhere"><dt className="text-xs font-bold text-mt-secondary">{text}</dt>
        <dd className="mt-0.5 text-mt-ink">{value === "" ? "Sin datos" : value ?? "Sin datos"}
          {text === descriptionLabel && <p className="text-xs text-mt-muted">{descriptionHelp}</p>}</dd></div>)}
  </dl>;
}

/** Section 1 «Datos, ruta y vuelo» (brechas §1.3): read-only list without `changed`, otherwise the fields of `editor-general`. */
export default function General({ data, catalogs = {}, changed, changedCollection, blocked, errors = {}, card }: {
  data: GeneralData; catalogs?: Catalogs; changed?: () => void; blocked?: boolean; errors?: GeneralErrors;
  changedCollection?: (name: (typeof orderedCollections)[number][0]) => void;
  /** Card image slot of «Tarjeta de la portada» (spec 010 D9). */
  card?: ReactNode;
}) {
  const [countryIds, setCountryIds] = useState(() => data.countries.map(({ id }) => id));
  const cardHeading = <div><h3 id="tarjeta-portada" className="text-sm font-bold text-mt-ink">Tarjeta de la portada</h3>
    <p className="mt-1 text-xs text-mt-muted">La portada muestra una tarjeta por MTPE. El precio desde se calcula con las salidas publicadas.</p></div>;
  if (!changed) return <div className="grid gap-6"><ReadOnly data={data} />
    {card && <section aria-labelledby="tarjeta-portada" className="grid gap-3 border-t border-mt-border pt-5">{cardHeading}{card}</section>}</div>;
  const text = (name: Key, className?: string) => <TextField name={name} data={data} errors={errors} className={className} />;
  const suggestions = (catalogs.countries ?? []).filter(({ id }) => countryIds.includes(id)).flatMap(({ cities = [] }) => cities);
  const save = (key: string) => <button className={`${buttonSecondary} justify-self-start`} name="group" value={key} formNoValidate disabled={blocked}>Guardar {key === "airlines" ? "aerolíneas" : key === "countries" ? "países" : "selección"}</button>;
  return <div className="grid gap-6">
    <div className="grid gap-4 sm:grid-cols-3">
      {text("title", "sm:col-span-2")}
      <div className="grid content-start gap-1.5 text-xs font-bold text-mt-secondary">Código único MTPE
        <p className="flex min-h-11 items-center rounded-xl border border-mt-border bg-mt-canvas px-3 font-mono text-sm text-mt-ink">MTPE-{data.mtpeCode}</p>
        <span className="font-normal text-mt-muted">Se define al crear o clonar el programa.</span>
      </div>
      {text("destination")}
      {selects.map(([key, text, source]) => <label key={key} className={label}>{text}
        <select className={fieldClass} name={key} defaultValue={data[key] ?? ""} aria-invalid={errors[key] ? true : undefined}
          aria-describedby={errors[key] ? `error-${key}` : undefined}>
          <option value="">Sin datos</option>
          {catalogs[source]?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        {errors[key] && <span id={`error-${key}`} className="font-semibold text-rose-700">{errors[key]}</span>}
      </label>)}
      {text("days")}{text("nights")}
      <label className={label}>Origen<input name="origin" list="origenes" className={fieldClass} defaultValue={data.origin ?? ""} /></label>
      <datalist id="origenes">{catalogs.origins?.map(({ id, name }) => <option key={id} value={name} />)}</datalist>
    </div>
    {catalogs.zones && <OrderedSelection label="Zonas del programa" selected={data.zones} options={catalogs.zones} name="zones" blocked={blocked}
      changed={() => changedCollection?.("zones")} />}
    <Group title="Países">
      <div className="flex flex-wrap gap-2">{catalogs.countries?.map(({ id, name, iso2 }) => <label key={id} className={chip}>
        <input type="checkbox" name="countries" value={id} defaultChecked={countryIds.includes(id)} className="size-4 accent-mt-blue"
          onChange={(event) => { const { checked } = event.currentTarget; setCountryIds((ids) => checked ? [...ids, id] : ids.filter((item) => item !== id)); }} />
        <span aria-hidden="true">{flagEmoji(iso2 ?? null)}</span>{name}</label>)}</div>
      {save("countries")}
    </Group>
    <Cities initial={data.cities} suggestions={suggestions} changed={changed} />
    <Group title="Vuelo y aerolíneas" icon={<Plane className="size-3.5" aria-hidden="true" />}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Etiqueta de vuelo
          <select className={fieldClass} name="flightLabel" defaultValue={data.flightLabel ?? ""}>
            <option value="">Sin etiqueta</option>
            {flightLabels.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        {text("airRoute")}
      </div>
      <div className="flex flex-wrap gap-2">{catalogs.airlines?.map((airline) => <label key={airline.id} className={chip}>
        <input type="checkbox" name="airlines" value={airline.id} defaultChecked={data.airlines.some(({ id }) => id === airline.id)} className="size-4 accent-mt-blue" />
        <Airline airline={airline} />{airline.name}</label>)}</div>
      {save("airlines")}
    </Group>
    <section aria-labelledby="tarjeta-portada" className="grid gap-3 border-t border-mt-border pt-5">
      {cardHeading}
      {card}
      {catalogs.cardPromotions ? <div className="grid gap-2">
        <OrderedSelection label={orderedCollections[1][1]} selected={data.cardPromotions} options={catalogs.cardPromotions} name="cardPromotions"
          blocked={blocked} changed={() => changedCollection?.("cardPromotions")} />
        {!catalogs.cardPromotions.length && !data.cardPromotions.length && <p className="text-xs text-mt-muted">Asigna una promoción a una salida para poder destacarla.</p>}
        {save("cardPromotions")}
      </div> : <p className="text-xs text-mt-secondary">{orderedCollections[1][1]}: {data.cardPromotions.map(({ name }) => name).join(" · ") || "Sin datos"}</p>}
    </section>
    <div className="grid gap-4 sm:grid-cols-2">
      {text("bookingUrl")}{text("descriptionUrl")}
      {flags.map(([key, text]) => <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-bold text-mt-secondary">
        <input name={key} type="hidden" value="off" />
        <input name={key} type="checkbox" defaultChecked={data[key]} className="size-4 accent-mt-blue" />{text}
      </label>)}
      {text("newBadgeLabel")}{text("newBadgeEndsOn")}
    </div>
  </div>;
}
