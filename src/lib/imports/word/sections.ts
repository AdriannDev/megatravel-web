import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { tableSection } from "./tables";

const sectionNames = {
  general: /^(?:datos generales|informacion general|resumen del programa)$/,
  includes: /^(?:(?:el programa )?incluye|inclusiones|servicios incluidos)$/,
  excludes: /^(?:(?:el programa )?no incluye|exclusiones|servicios no incluidos)$/,
  itinerary: /^itinerario(?: (?:de viaje|detallado))?$/,
  hotels: /^(?:hoteles|alojamiento|hoteles previstos|hoteles o similares|hoteles previstos o similares)$/,
  rates: /^(?:tarifas|precios)(?: (?:en )?(?:usd|dolares(?: americanos| estadounidenses)?))?$/,
  departures: /^(?:salidas|fechas de salida|salidas programadas|proximas salidas)$/,
};
type Section = keyof typeof sectionNames;
type Sections = Record<Section, WordElement[]>;
const otherHeading = /^(?:condiciones|terminos y condiciones|requisitos|notas|observaciones|suplementos|promociones|servicios opcionales|tours opcionales|importante)(?:\b|:)/;
export const dayLabel = /^\s*d[ií]a\s*0*(\d{1,3})\b\s*(?:[:.)\-–—]\s*)?([\s\S]*)$/i;
const date = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?|\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre))\b/i;

function identify(text: string) {
  const colon = text.indexOf(":");
  const label = colon < 0 ? text : text.slice(0, colon);
  const key = labelKey(label).replace(/[()]/g, "");
  for (const name of Object.keys(sectionNames) as Section[]) {
    if (sectionNames[name].test(key)) return { name, content: colon < 0 ? "" : text.slice(colon + 1).trim(), label };
  }
  return undefined;
}

export function wordSections(elements: WordElement[], checkTime: () => void) {
  const sections: Sections = { general: [], includes: [], excludes: [], itinerary: [], hotels: [], rates: [], departures: [] };
  let current: Section | undefined = "general";
  for (const element of elements) {
    checkTime();
    const first = Array.isArray(element) ? element[0] : [element.text];
    const heading = first?.length === 1 ? identify(first[0]) : undefined;
    if (heading) {
      current = heading.name;
      if (current === "rates") sections.rates.push({ text: heading.label, heading: true });
      if (heading.content) sections[current].push({ text: heading.content, heading: false });
      if (Array.isArray(element) && element.length > 1) sections[current].push(element.slice(1));
      continue;
    }
    if (Array.isArray(element)) {
      const target = tableSection(element) ?? current;
      if (target) sections[target].push(element);
    } else if (dayLabel.test(element.text)) {
      current = "itinerary";
      sections.itinerary.push(element);
    } else if (otherHeading.test(labelKey(element.text)) || (element.heading && current !== "general" && current !== "itinerary")) {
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
