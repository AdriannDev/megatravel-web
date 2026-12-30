import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { tableSection } from "./tables";

export const conditionHeading = /^(?:requisitos(?: de viaje)?$|requisitos indispensables\b|condiciones de pagos?\b|politicas de cancelacion\b)/;
const insuranceHeading = /^(?:cobertura (?:de|del) seguro(?: de viaje)?|seguro(?: de viaje)?)(?:\s*:|$)/;
const sectionNames = {
  general: /^(?:datos generales|informacion general|resumen del programa)$/,
  includes: /^(?:(?:el (?:programa|viaje|precio) )?incluye|inclusiones|servicios incluidos)$/,
  excludes: /^(?:(?:el (?:programa|viaje|precio) )?no incluye|exclusiones|servicios no incluidos)$/,
  itinerary: /^itinerario(?: (?:de viaje|detallado|del circuito))?$/,
  hotels: /^(?:hoteles|alojamiento|hoteles previstos|hoteles o similares|hoteles previstos o similares)$/,
  rates: /^(?:tarifas(?: especiales)?|precios)(?: (?:en )?(?:usd|dolares(?: americanos| estadounidenses)?))?$/,
  departures: /^(?:salidas?|fechas de salida|salidas programadas|proximas salidas)$/,
  visits: /^(?:visitas y excursiones|(?:tours|excursiones) opcionales)$/,
  conditions: conditionHeading,
};
type Section = keyof typeof sectionNames;
type Sections = Record<Section, WordElement[]>;
const otherHeading = /^(?:condiciones|terminos y condiciones|requisitos|notas|observaciones|suplementos|promociones|servicios opcionales|importante)\b/;
const month = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre";
const date = new RegExp(`\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[./-]\\d{1,2}(?:[./-]\\d{2,4})?|\\d{1,2}\\s+(?:de\\s+)?(?:${month})|(?:${month})\\s*:\\s*\\d{1,2})\\b`, "i");
export const wordHeadingKey = (value: string) => labelKey(value).replace(/^i /, "");
export const dayLabel = /^\s*(?:d[ií]a|day)\s*0*(\d{1,3})(?!\d)(?![^\r\n]*[,;]\s*d[ií]a\s*\d)\s*(?:[:.)\-–—]\s*)?([\s\S]*)$/i;

function identify(text: string) {
  const colon = text.indexOf(":");
  const label = colon < 0 ? text : text.slice(0, colon);
  const key = wordHeadingKey(label).replace(/[()]/g, "");
  for (const name of Object.keys(sectionNames) as Section[]) {
    if (sectionNames[name].test(key)) return { name, content: colon < 0 ? "" : text.slice(colon + 1).trim(), label, key };
  }
  return undefined;
}

export function wordSections(elements: WordElement[], checkTime: () => void) {
  const sections: Sections = { general: [], includes: [], excludes: [], itinerary: [], hotels: [], rates: [], departures: [], visits: [], conditions: [] };
  let current: Section | undefined = "general";
  let specialRates = false;
  let skippingInsurance = false;
  let itineraryNotes: WordElement[] | undefined;
  for (const element of elements) {
    checkTime();
    const title = Array.isArray(element) ? element[0]?.[0] ?? "" : element.text;
    const key = wordHeadingKey(title);
    if (/^reglas y condiciones generales\b/.test(key)) break;
    if (Array.isArray(element) && /^(?:cobertura (?:de|del) seguro|seguro(?: de viaje)?|vuelos|detalle de vuelos|itinerario (?:de vuelos|aereo))\b/.test(key)) continue;
    if (!Array.isArray(element) && insuranceHeading.test(key)) {
      skippingInsurance = true;
      current = undefined;
      itineraryNotes = undefined;
      continue;
    }
    const first = (Array.isArray(element) ? element[0]?.filter(Boolean) : [element.text]) ?? [];
    const heading = first.length === 1 ? identify(first[0]) : undefined;
    if (skippingInsurance) {
      if (!heading && !otherHeading.test(key) && !(Array.isArray(element) && tableSection(element))) continue;
      skippingInsurance = false;
    } else if (current === "conditions") {
      sections.conditions.push(element);
      continue;
    }
    const dayHeading = heading && (
      heading.name === "visits" && heading.key !== "visitas y excursiones" ||
      /^(?:no )?incluye$/.test(heading.key) && first[0].includes(":")
    );
    if (current === "itinerary" && dayHeading && !Array.isArray(element) && !element.heading) {
      (itineraryNotes ?? sections.itinerary).push(element);
      continue;
    }
    if (heading) {
      itineraryNotes = undefined;
      current = heading.name;
      specialRates = current === "rates" && heading.key.startsWith("tarifas especiales");
      if (current === "conditions") sections.conditions.push({ text: first[0], heading: true });
      else {
        if (current === "rates" || current === "visits") sections[current].push({ text: heading.label, heading: true });
        if (heading.content) sections[current].push({ text: heading.content, heading: false });
      }
      if (Array.isArray(element) && element.length > 1) sections[current].push(element.slice(1));
      continue;
    }
    if (Array.isArray(element)) {
      const target = current === "visits" || current === "rates" && specialRates
        ? current : tableSection(element) ?? current;
      if (target) sections[target].push(element);
      if (target && target !== "itinerary") {
        if (current === "itinerary") current = undefined;
        itineraryNotes = undefined;
      }
    } else if ((current === "itinerary" || sections.itinerary.length === 0) && dayLabel.test(element.text)) {
      current = "itinerary";
      for (const note of itineraryNotes ?? []) {
        checkTime();
        sections.itinerary.push(note);
      }
      itineraryNotes = undefined;
      sections.itinerary.push(element);
    } else if (current === "itinerary" && (itineraryNotes || /^notas\b|^nota\s*:\s*$/i.test(element.text))) {
      (itineraryNotes ??= []).push(element);
    } else if ((current === "includes" || current === "excludes") && /^nota(?:s| importante)?\s*:/i.test(element.text)) {
      sections[current].push(element);
    } else if (otherHeading.test(wordHeadingKey(element.text)) ||
      (element.heading && current !== "general" && current !== "itinerary" && current !== "visits")) {
      current = undefined;
    } else if (current) {
      sections[current].push(element);
    }
  }
  return {
    sections,
    departureDates: sections.departures.some((element) => {
      checkTime();
      return Array.isArray(element) ? element.some((row) => row.some((value) => date.test(value))) : date.test(element.text);
    }),
  };
}
