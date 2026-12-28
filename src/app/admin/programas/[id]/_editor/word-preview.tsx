import { formatShortDate, formatUsd } from "../../../../../lib/content/format";
import type { WordBlockId, WordPreview } from "../../../../../lib/imports/word";
import type { WordDepartureInput, WordIssue } from "../../../../../lib/imports/word/types";
import type { PricesData } from "./block-6";
import type { ToursData } from "./block-7";

type WordBlockData = { [K in WordBlockId]?: WordPreview["blocks"][K]["data"] };
export type WordSelection = Omit<WordBlockData, "departures"> & { departures?: WordDepartureInput[] };
export type WordComparison = Omit<WordBlockData, "rates" | "supplements" | "tours"> &
  Pick<Partial<PricesData>, "rates" | "supplements"> & { tours?: ToursData["saved"]; useGlobalConditions?: boolean };
export const generalKeys = ["mtpeCode", "title", "days", "nights", "destination", "recorrido", "cities", "countries", "airlines", "flightLabel", "airRoute", "origin"] as const;
const wordFields: Record<string, string> = {
  mtpeCode: "Código MTPE", title: "Título", days: "Días", nights: "Noches", destination: "Destino", recorrido: "Recorrido", cities: "Ciudades",
  countries: "Países", airlines: "Aerolíneas", flightLabel: "Vuelo", airRoute: "Ruta aérea", country: "País", city: "Ciudad",
  hotel: "Hotel", hotelCategory: "Categoría", label: "Concepto", amount: "Importe", day: "Día", origin: "Origen", date: "Salida", returnDate: "Regreso", body: "Descripción",
};


export function wordNotice({ row, field, message, detail, code }: WordIssue) {
  if (code === "duration_mismatch") return `Revisa la duración. ${detail} Se usarán los días de la cabecera.`;
  if (code === "departure_return" && detail) return `Fila ${row}: ${detail}`;
  if (code === "departure_year" && detail) {
    return `Fila ${row}: la salida pasa al año siguiente (${formatShortDate(detail)}). Comprueba el año.`;
  }
  const label = field && wordFields[field];
  const subject = row ? `Fila ${row}${label ? ", " + label.toLowerCase() : ""}` : label;
  if (subject && detail && (code === "catalog_missing" || code === "catalog_ambiguous" || code === "missing")) {
    const names = detail.split(", ");
    const list = new Intl.ListFormat("es").format(names);
    if (code === "missing") return `${subject}: completa el dato en el editor para ${list}.`;
    if (code === "catalog_ambiguous") return `${subject}: hay varias coincidencias en el catálogo para ${list}.`;
    return `${subject}: ${names.length === 1 ? "no está" : "no están"} en el catálogo: ${list}.`;
  }
  const hint = subject ? `${subject}: ${message[0].toLowerCase()}${message.slice(1)}` : message;
  if (!detail) return hint;
  const separator = code === "departure_mismatch" ? ". " : ": ";
  return `${hint.replace(/\.$/, "")}${separator}${detail.replace(/\.$/, "")}.`;
}

function money(value: string | number | null) {
  if (value === null || value === "") return "Sin precio";
  const amount = Number(String(value).replace(",", "."));
  return Number.isFinite(amount) ? formatUsd(amount) : value;
}

export function departureSummary({ created, skipped }: { created: number; skipped: { priceDiffers: boolean }[] }) {
  const different = skipped.filter(({ priceDiffers }) => priceDiffers).length;
  const message = created === 1 ? "Se creó 1 salida en borrador." : `Se crearon ${created} salidas en borrador.`;
  if (!skipped.length) return message;
  const existing = skipped.length === 1 ? "1 fecha ya existía y no se cambió." : `${skipped.length} fechas ya existían y no se cambiaron.`;
  const price = different === 1 ? "1 tiene un precio distinto." : `${different} tienen un precio distinto.`;
  return [message, existing, different ? price : ""].filter(Boolean).join(" ");
}

type WordDepartures = WordPreview["blocks"]["departures"]["data"];
export function departureTable(rows: WordDepartures, byDate: Map<string, WordDepartures> | undefined,
  quotaInput: (index: number, label: string) => React.ReactNode) {
  return <table className="w-full text-left text-xs tabular-nums">
    <thead className="sticky top-0 bg-mt-canvas text-mt-secondary"><tr>
      <th scope="col" className="p-2">Salida</th><th scope="col" className="p-2 text-right">Doble del Word</th>
      <th scope="col" className="p-2">Cupo</th>
      {byDate && <th scope="col" className="px-4 py-2">Al guardar</th>}
    </tr></thead>
    <tbody>{rows.map(({ date, priceDouble }, index) => {
      const existing = byDate?.get(date);
      const prices = [...new Set(existing?.map((row) => row.priceDouble))];
      return <tr key={index} className="border-t border-mt-border">
        <td className="p-2"><time dateTime={date}>{formatShortDate(date)}</time></td>
        <td className="p-2 text-right font-semibold">{formatUsd(priceDouble)}</td>
        <td className="p-2">{existing ? "—" : quotaInput(index, `Cupo del ${formatShortDate(date)}`)}</td>
        {byDate && <td className="px-4 py-2">{!existing ? "Nueva" :
          <><strong>{existing.length === 1 ? "Ya existe" : `Ya existen ${existing.length}`}</strong> · Se omite
            {prices.length > 1 ? <span className="text-amber-900"> · precios actuales: {new Intl.ListFormat("es").format(prices.map(formatUsd))}</span> :
              prices[0] !== priceDouble && <span className="text-amber-900"> · precio distinto: hoy {formatUsd(prices[0])}</span>}</>}</td>}
      </tr>;
    })}</tbody>
  </table>;
}

const subheadings = { requisito: "Requisitos", condicion: "Condiciones propias", tarifa: "Tarifas", suplemento: "Suplementos" };

export function wordDetails(data: WordSelection[WordBlockId] | WordComparison[WordBlockId], fields: (typeof generalKeys)[number][],
  source?: WordPreview["blocks"]["general"]["source"]) {
  if (!Array.isArray(data)) return fields.map((key) => {
    const value = data?.[key];
    const text = Array.isArray(value) ? value.join(", ") : String(value ?? "");
    const candidate = key === "title" || key === "cities" || key === "flightLabel" ? source?.[key] : undefined;
    const original = Array.isArray(candidate) ? candidate.join(", ") : candidate;
    return <li key={key} className="wrap-anywhere"><span className="font-semibold">{wordFields[key]}</span> · {original && text && original !== text &&
      <><span className="text-mt-secondary">{original}</span> → <span className="sr-only">Se guardará como </span></>}{text || "—"}</li>;
  });
  const items = data.map((row, index) => {
    const previous = data[index - 1];
    if ("name" in row) return <li key={index} className="border-b border-mt-border py-1 last:border-none">
      <div className="flex justify-between gap-2 font-bold"><span>{row.name}</span><span className="shrink-0">{money(row.amount)}</span></div>
      {row.body && (row.body.length <= 90 ? <p>{row.body}</p> : <details className="group">
        <summary className="cursor-pointer text-mt-blue"><span className="group-open:hidden">{row.body.slice(0, 88)}… </span>
          <span className="font-semibold group-open:hidden">Ver más</span><span className="hidden group-open:inline">Ocultar descripción</span></summary>
        <p>{row.body}</p></details>)}
    </li>;
    if ("amount" in row) return <li key={index} className="flex justify-between gap-2"><span>{row.label}</span>
      <strong className="shrink-0 tabular-nums">{money(row.amount)}</strong></li>;
    if ("day" in row) return <li key={index} className="mb-1"><strong>Día {row.day} · {row.title}</strong> {row.body}</li>;
    if ("hotel" in row) return <li key={index}>{[row.hotel, row.hotelCategory, row.city, row.country || "Falta el país"].join(" · ")}</li>;
    if ("kind" in row) return <li key={index}>
      {row.kind !== "incluye" && row.kind !== "no_incluye" && (!previous || !("kind" in previous) || row.kind !== previous.kind) &&
        <strong className="block pt-1">{subheadings[row.kind]}</strong>}
      {row.body}</li>;
  });
  if (items.length <= 6) return items;
  return [...items.slice(0, 3), <li key="more">
    <details className="group/list">
      <summary className="cursor-pointer py-2 font-bold text-mt-blue focus-visible:outline-2 focus-visible:outline-mt-blue">
        <span className="group-open/list:hidden">Ver {items.length - 3} más</span>
        <span className="hidden group-open/list:inline">Ver menos</span>
      </summary>
      <ul>{items.slice(3)}</ul>
    </details>
  </li>];
}
