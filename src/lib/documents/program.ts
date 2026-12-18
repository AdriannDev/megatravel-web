import type { ProgramJson } from "../content/export";
import { formatShortDate, formatUsd } from "../content/format";
import { formatMtpe } from "../content/mtpe";
import type { DownloadKind } from "../media/downloads";

export type DocumentKind = Exclude<DownloadKind, "social">;
type TextRole = "h1" | "h2" | "h3" | "day" | "meta" | "p";
type TableBlock = { role: "table"; headers: string[]; widths: number[]; rows: string[][] };
type Block = { role: TextRole; text: string } | { role: "list"; items: string[] } | TableBlock;
export type ProgramDocument = { title: string; blocks: Block[] };
export type DocumentImage = { bytes: Buffer; width: number; height: number; alt: string };

export const DOCUMENT_LANGUAGE = "es-PE";
export const documentColors = {
  title: "063B80", accent: "0049FC", secondary: "52677F", border: "E0E7EF", header: "EAF1FA", stripe: "F6F9FC", body: "222222",
};
export const MAX_PROJECTION_BYTES = 256 * 1024;
export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024;
export class DocumentTooLarge extends Error {}

function clean(text: string | null) {
  return (text ?? "").replace(/\r\n?/g, "\n")
    .replace(/\p{Cc}/gu, (char) => char === "\n" ? char : char === "\t" ? " " : "")
    .normalize("NFC").trim();
}

/** The output allowlist and order for both formats. The source already resolves public visibility and templates. */
export function projectProgramDocument(program: ProgramJson, kind: DocumentKind): ProgramDocument {
  const blocks: Block[] = [];
  const text = (role: TextRole, value: string | null) => {
    const normalized = clean(value);
    if (normalized) blocks.push({ role, text: normalized });
  };
  const section = (heading: string, rows: string[], notes: string[] = []) => {
    const items = rows.map(clean).filter(Boolean);
    const paragraphs = notes.map(clean).filter(Boolean);
    if (!items.length && !paragraphs.length) return;
    text("h2", heading);
    if (items.length) blocks.push({ role: "list", items });
    for (const note of paragraphs) text("p", note);
  };
  const table = (heading: string, headers: string[], widths: number[], rows: string[][], notes: string[] = []) => {
    const cells = rows.map((row) => row.map(clean)).filter((row) => row.some(Boolean));
    const paragraphs = notes.map(clean).filter(Boolean);
    if (!cells.length && !paragraphs.length) return;
    text("h2", heading);
    if (cells.length) blocks.push({ role: "table", headers, widths, rows: cells });
    for (const note of paragraphs) text("p", note);
  };

  if (kind === "conditions") {
    text("h1", "Condiciones");
    text("p", program.title);
    text("p", formatMtpe(program.code));
    section("Condiciones del programa", program.conditions);
    if (clean(program.legalNotice)) {
      text("h2", "Aviso legal");
      text("p", program.legalNotice);
    }
    return { title: "Condiciones del programa", blocks };
  }

  text("h1", program.title);
  text("meta", formatMtpe(program.code));
  text("meta", `${program.days} ${program.days === 1 ? "día" : "días"} / ${program.nights} ${program.nights === 1 ? "noche" : "noches"}`);
  const destinations = [program.destination, ...program.zones, ...program.countries, ...program.cities].map(clean).filter(Boolean);
  text("meta", [...new Set(destinations)].join(" · "));

  const itinerary = program.itinerary.filter(({ title, body }) => clean(title) || clean(body));
  if (itinerary.length) text("h2", "Itinerario");
  for (const day of itinerary) {
    const title = clean(day.title);
    text("day", title ? `Día ${day.day} · ${title}` : `Día ${day.day}`);
    text("p", day.body);
  }
  section("Incluye", program.includes);
  section("No incluye", program.excludes);
  section("Requisitos", program.requirements);

  table("Salidas vigentes", ["Fecha", "Regreso", "Precio doble", "Estado"], [19, 19, 25, 37], program.departures.map((departure) => {
    const previous = departure.pricePrevious === null ? "" : `Antes: ${formatUsd(departure.pricePrevious)}`;
    return [
      formatShortDate(departure.date), formatShortDate(departure.returnDate),
      [formatUsd(departure.priceDouble), previous].filter(Boolean).join("\n"),
      ["Vigente", clean(departure.priceCondition)].filter(Boolean).join("\n"),
    ];
  }));
  table("Hoteles", ["Ciudad", "Hotel", "Categoría"], [28, 52, 20], program.hotels.map(({ hotel, category, city, country }) =>
    [[city, country].map(clean).filter(Boolean).join(" · "), hotel, category]), program.hotelNotes);
  const priced = ({ label, amount }: ProgramJson["rates"][number]) => [label, formatUsd(amount)];
  table("Tarifas", ["Habitación", "Precio"], [72, 28], program.rates.map(priced), program.rateNotes);
  table("Suplementos", ["Concepto", "Precio"], [72, 28], program.supplements.map(priced), program.supplementNotes);

  const tours = program.optionalTours.filter(({ name, body, amount }) => clean(name) || clean(body) || amount !== null);
  if (tours.length) text("h2", "Tours opcionales");
  for (const tour of tours) {
    text("h3", tour.name);
    text("p", tour.body);
    if (tour.amount !== null) text("p", formatUsd(tour.amount));
  }
  section("Condiciones", program.conditions);
  return { title: "Descriptivo de viaje", blocks };
}
