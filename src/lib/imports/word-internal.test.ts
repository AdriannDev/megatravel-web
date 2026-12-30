import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { expect, test } from "vitest";
import { internalFormat } from "./fixtures/internal-format";
import { readWord } from "./word";
import { conditionCandidate } from "./word/conditions";
import { wordDocument } from "./word/document";
import { readWordPackage } from "./word/package";
import { wordSections } from "./word/sections";

const checkTime = () => {};
const documentPath = "word/document.xml";
function updateDocumentXml(bytes: Uint8Array, update: (xml: string) => string) {
  const files = unzipSync(bytes);
  files[documentPath] = strToU8(update(strFromU8(files[documentPath])));
  return zipSync(files);
}

const catalogs = {
  countries: [
    { id: "island", name: "Isla de Luz", cities: ["Villa Lirio"] },
    { id: "valley", name: "Valle Dorado", cities: ["Xi’el"] },
  ],
  airlines: [{ id: "airline", name: "Aerolínea Brisa" }],
  hotelCategories: [],
};

test.each(["DIA 02VILLA LIRIO", "DAY 02 VILLA LIRIO"])("reads a day headed %s and retains inline notes", (heading) => {
  const document = updateDocumentXml(internalFormat(), (xml) => xml
    .replace("Nota: Llevar abrigo.", "Notas: Llevar abrigo.")
    .replace("DÍA 02 – XI’EL", heading));
  const { itinerary } = readWord(document).blocks;
  expect(itinerary.data.map(({ day }) => day)).toEqual([1, 2, 3]);
  expect(itinerary.data[0].body).toContain("Notas: Llevar abrigo.\nEXCURSIÓN OPCIONAL: Invernadero.");
  expect(itinerary.data[1].title).toBe("VILLA LIRIO");
});

test("a recap in the final notes does not replace an earlier day", () => {
  const document = updateDocumentXml(internalFormat({ itineraryNotes: "Nota:" }), (xml) => xml.replace(
    "La última visita se confirma durante el viaje.", "Día 1 paseo por el bosque, día 2 visita al pueblo.",
  ));
  const { itinerary } = readWord(document).blocks;
  expect(itinerary.data.map(({ day }) => day)).toEqual([1, 2, 3]);
  expect(itinerary.data[2].body).toBe("Traslado de regreso.");
});

test("corrects a repeated day when the next printed number confirms the gap", () => {
  const document = updateDocumentXml(internalFormat(), (xml) => xml.replace("DÍA 02 – XI’EL", "DÍA 01 – XI’EL"));
  const { itinerary } = readWord(document).blocks;
  expect(itinerary.data.map(({ day }) => day)).toEqual([1, 2, 3]);
  expect(itinerary.data[1].title).toBe("XI’EL");
  expect(itinerary.issues).toContainEqual(expect.objectContaining({ field: "day", row: 2 }));
});

test("recognizes price inclusions and preserves a note with its paragraph in the same list", () => {
  const document = updateDocumentXml(internalFormat(), (xml) => xml
    .replaceAll("EL VIAJE", "EL PRECIO")
    .replace("Nota: El traslado es compartido.", "Nota importante:</w:t></w:r></w:p><w:p><w:r><w:t>Consultar el horario."));
  const { includes, excludes } = readWord(document).blocks;
  expect(includes.data.at(-1)?.body).toBe("Nota importante: Consultar el horario.");
  expect(excludes.data[0]?.body).toBe("Bebidas durante las comidas");
});

test.each(["HOTEL O SIMILAR", "HOTELES", "HOTELES O SIMILARES", "HOTEL PREVISTOS O SIMILARES", "HOTELE PREVISTOS"])(
  "reads a hotel headed %s without the explanatory footer", (label) => {
    const document = updateDocumentXml(internalFormat({ hotelRows: [["Villa Lirio", "Posada del Viento", "Turista"], ["La lista es orientativa."]] }),
      (xml) => xml.replace(">Ciudad<", ">Destino<").replace(">Hotel<", `>${label}<`));
    expect(readWord(document).blocks.hotels.data).toEqual([
      { country: "", city: "Villa Lirio", hotel: "Posada del Viento", hotelCategory: "Turista" },
    ]);
  },
);

test.each([
  [["FECHAS DE SALIDA", "FECHA DE RETORNO", "RÉGIMEN"], ["12 abril", "14 abril", "Completo"]],
  [["CABINA", "SALIDAS / RETORNO"], ["Interior", "12 abril – 14 abril"]],
  [["FECHAS SALIDA / RETORNO", "HOTELES"], ["12 abril – 14 abril", "Turista"]],
  [["HOTELES", "FECHAS"], ["Turista", "12 abril – 14 abril"]],
] as const)("keeps fare amounts in their columns for %j", (columns, cells) => {
  const { rates, departures } = readWord(internalFormat({
    rateColumns: [...columns, "DOBLE//TRIPLE", "SIMPLE", "CHD 2 – 5.99 AÑOS"],
    rateRows: [[...cells, "USD 210", "OR", "USD 125"]],
  }), { today: "2026-01-01" }).blocks;
  expect(rates.data).toEqual([
    { label: "Doble", amount: 210 }, { label: "Triple", amount: 210 }, { label: "Niño (2 - 5.99 años)", amount: 125 },
  ]);
  expect(departures.data).toEqual([{ date: "2026-04-12", priceDouble: 210 }]);
});

test.each(["CHD 2 – 11AÑOS", "NIÑO 2-9", "NIÑO 2-11", "CHD 7-11 AÑOS"])("reads the child price under %s", (child) => {
  const { rates } = readWord(internalFormat({ rateColumns: ["Salida", child], rateRows: [["12/04", "USD 120"]] })).blocks;
  const [start, end] = child.match(/\d+/g) ?? [];
  expect(rates.data).toEqual([{ label: `Niño (${start} - ${end} años)`, amount: 120 }]);
});

test("reads room prices from a category table without dates", () => {
  const { rates, departures } = readWord(internalFormat({
    rateColumns: ["HOTELES", "DOBLE/TRIPLE", "SENCILLA"], rateRows: [["Turista", "USD 270", "-"]], departures: [],
  })).blocks;
  expect(rates.data).toEqual([{ label: "Doble", amount: 270 }, { label: "Triple", amount: 270 }]);
  expect(departures.data).toEqual([]);
});

test("a spanning supplement keeps the room prices aligned with the table grid", () => {
  const document = updateDocumentXml(internalFormat({
    rateColumns: ["Salida", "Retorno", "Doble", "Sencilla", "CHD 2 – 11AÑOS"],
    rateRows: [["12/04", "14/04", "USD 210", "USD 300", "USD 160"], ["Suplemento de temporada", "USD 34", "USD 52", "USD 16"]],
  }), (xml) => xml.replace(/<w:tc>(?=<w:p>[^<]*(?:<[^>]+>)*Suplemento de temporada)/,
    '<w:tc><w:tcPr><w:gridSpan w:val="2"/></w:tcPr>'));
  expect(readWord(document).blocks.supplements.data).toEqual([
    { label: "Suplemento de Temporada · Hab. Niño", amount: 16 },
    { label: "Suplemento de Temporada · Hab. Doble", amount: 34 },
    { label: "Suplemento de Temporada · Hab. Sencilla", amount: 52 },
  ]);
});

test("retains the title and description of a tour with vertically merged price rows", () => {
  const document = updateDocumentXml(internalFormat({ tourRows: [
    ["Puente de Piedra", "Caminata junto al río", "USD 23\nMAR"], ["MERGED NAME", "MERGED BODY", "USD 31\nABR"],
  ] }), (xml) => xml.replace(/<w:tc>.*?<\/w:tc>/g, (cell) => {
    if (cell.includes(">Puente de Piedra<") || cell.includes(">Caminata junto al río<")) {
      return cell.replace("<w:tc>", '<w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr>');
    }
    return cell.includes(">MERGED ") ? "<w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc>" : cell;
  }));
  expect(readWord(document).blocks.tours.data).toEqual([
    { name: "Puente de Piedra (MAR)", body: "Caminata junto al río", amount: 23 },
    { name: "Puente de Piedra (ABR)", body: "Caminata junto al río", amount: 31 },
  ]);
});

test("reads a tour under the per-person tariff heading", () => {
  const { tours } = readWord(internalFormat({
    tourColumns: ["Excursión", "Descripción del servicio", "Tarifa por persona"],
    tourRows: [["Paseo por la laguna", "Traslado y guía", "USD 25"]],
  })).blocks;
  expect(tours.data).toEqual([{ name: "Paseo por la laguna", body: "Traslado y guía", amount: 25 }]);
});

test("reads tours without a description column and skips an unnamed placeholder", () => {
  const { tours } = readWord(internalFormat({
    tourColumns: ["Nombre", "Precio por pax"],
    tourRows: [["Paseo por los molinos", "USD 27"], ["", "En preparación"]],
  })).blocks;
  expect(tours.data).toEqual([{ name: "Paseo por los molinos", body: "", amount: 27 }]);
});

test("keeps a tariff note containing a decimal age out of the departure rows", () => {
  const { notes, departures } = readWord(internalFormat({
    rateRows: [["08/04", "10/04", "USD 400"], ["*Infante:\n0 a 1.75 años, consulta en la oficina."]],
  }), { today: "2026-01-01" }).blocks;
  expect(notes.data[0]?.body).toBe("*Infante: 0 a 1.75 años, consulta en la oficina.");
  expect(departures.issues).not.toContainEqual(expect.objectContaining({ code: "invalid", field: "date" }));
});

test("suggests each priced hotel at its minimum and flags a two-city package", () => {
  const { rates, hotels, departures } = readWord(internalFormat({
    rateColumns: ["FECHA DE SALIDA Y RETORNO", "HOTELES PREVISTOS O SIMILARES", "DOBLE"],
    rateRows: [
      ["12 abril – 14 abril", "Posada Luna / Casa Brisa", "USD 297"],
      ["12 abril – 14 abril", "Tarifas en TPL, SGL y CHD COTICE AQUÍ"],
      ["12 abril – 14 abril", "Albergue del Río", "USD 312"],
      ["18 abril – 20 abril", "Posada Luna/Casa Brisa", "USD 289"],
    ], hotelRows: [], departures: [],
  }), { today: "2026-01-01" }).blocks;
  expect(rates.data).toEqual([
    { label: "Doble · Posada Luna / Casa Brisa", amount: 289 }, { label: "Doble · Albergue del Río", amount: 312 },
  ]);
  expect(hotels.data.map(({ hotel, hotelCategory }) => [hotel, hotelCategory])).toEqual([
    ["Posada Luna / Casa Brisa", ""], ["Albergue del Río", ""],
  ]);
  expect(hotels.issues).toContainEqual(expect.objectContaining({ code: "ambiguous", field: "city" }));
  expect(departures.data).toEqual([{ date: "2026-04-12", priceDouble: 297 }, { date: "2026-04-18", priceDouble: 289 }]);
});

test("uses hotel table rows when rates also name hotels", () => {
  const { hotels, rates } = readWord(internalFormat({
    hotelRows: [["Villa Lirio", "Posada Luna / Casa Brisa", "Turista"]],
    rateColumns: ["HOTELES PREVISTOS O SIMILARES", "DOBLE"],
    rateRows: [["Posada Luna", "USD 289"], ["Albergue del Río", "USD 312"]],
  })).blocks;

  expect(hotels.data).toEqual([
    { country: "", city: "Villa Lirio", hotel: "Posada Luna / Casa Brisa", hotelCategory: "Turista" },
  ]);
  expect(rates.data).toEqual([
    { label: "Doble · Posada Luna", amount: 289 }, { label: "Doble · Albergue del Río", amount: 312 },
  ]);
});

test.each([
  ["SENDERO DE OTOÑO", "MTPE-987654", "03 DÍAS"],
  ["SENDERO DE OTOÑO", "03 DÍAS", "MTPE-987654"],
])("reads the title and code with the header order %j", (...header) => {
  const { general } = readWord(internalFormat({ header: [...header, "PAÍS (", "Isla de Luz", "CIUDADES: Villa Lirio- Puerto Nube-Bahía Alta- Saint-Martin."] })).blocks;
  expect(general.data).toMatchObject({ mtpeCode: 987654, title: "Sendero de Otoño", days: 3, countries: ["Isla de Luz"],
    cities: ["Villa Lirio", "Puerto Nube", "Bahía Alta", "Saint-Martin"] });
});

test("flags a cruise phrase while preserving the actual city names", () => {
  const { general } = readWord(internalFormat({ header: ["CIUDADES", "Villa Lirio, Crucero por el lago: Puerto Alba, en navegación, Puerto Nube."] })).blocks;
  expect(general.data.cities).toEqual(["Villa Lirio", "Puerto Alba", "Puerto Nube"]);
  expect(general.issues).toContainEqual(expect.objectContaining({ code: "ambiguous", field: "cities" }));
});

test.each([
  "Tiquete aéreo en la ruta Puerto Alba – Villa Lirio – Puerto Alba –vía Aerolínea Brisa.",
  "Boletos aéreos Puerto Alba –– Villa Lirio – Puerto Alba vía Puerto Nube con Aerolínea Brisa.",
])("cleans the route and identifies the airline from %s", (ticket) => {
  const { general } = readWord(internalFormat({ tickets: [ticket] }), { catalogs }).blocks;
  expect(general.data).toMatchObject({ airRoute: "Puerto Alba - Villa Lirio - Puerto Alba", airlineIds: ["airline"] });
});

test("R1: keeps the paragraphs and tables needed for the remaining blocks", () => {
  const { elements, parser } = wordDocument();
  readWordPackage(internalFormat(), parser, checkTime);
  const result = wordSections(elements, checkTime);
  expect(result).toMatchObject({
    departureDates: true,
    sections: {
      departures: expect.arrayContaining([expect.objectContaining({ text: "Abril: 08, 18" })]),
      rates: expect.arrayContaining([expect.any(Array), expect.objectContaining({ text: "Precios por viajero." })]),
      visits: expect.arrayContaining([expect.any(Array), expect.objectContaining({ text: "Los recorridos comienzan en el alojamiento." })]),
      hotels: expect.arrayContaining([expect.any(Array)]),
      conditions: expect.arrayContaining([
        expect.objectContaining({ text: "REQUISITOS INDISPENSABLES PARA LA RESERVACIÓN" }),
        expect.objectContaining({ text: "CONDICIONES DE PAGO PARA CONFIRMAR RESERVA" }),
        expect.arrayContaining([["POLÍTICAS DE CANCELACIÓN"]]),
        expect.objectContaining({ text: "Cambios de Fecha: Según disponibilidad." }),
        expect.any(Array),
      ]),
    },
  });
  expect(JSON.stringify(result.sections)).not.toContain("TEXTO LEGAL");
});

test("R2 and R3: reads the internal header, preserves the title code and resolves the air ticket", () => {
  const { data, issues } = readWord(internalFormat(), { catalogs }).blocks.general;
  expect(data).toMatchObject({
    mtpeCode: 845321, title: "Circuito de los Sauces (ABC)", days: 3, nights: 2,
    countries: ["Isla de Luz", "Valle Dorado"], countryIds: ["island", "valley"], cities: ["Villa Lirio", "Xi’el"],
    flightLabel: "Vuelo incluido", airRoute: "Puerto Alba - Villa Lirio - Puerto Alba", origin: "Puerto Alba",
    airlines: ["Aerolínea Brisa"], airlineIds: ["airline"],
  });
  expect(data).not.toHaveProperty("destination");
  expect(issues).not.toContainEqual(expect.objectContaining({ code: "catalog_missing" }));
  expect(issues).not.toContainEqual(expect.objectContaining({ code: "missing", field: "recorrido" }));
});

test("groups unresolved general catalog names by field and issue", () => {
  const { general } = readWord(internalFormat({ header: [
    "Países: Isla de Luz, Isla de Plata, Valle Dorado, Valle Verde.",
    "Ciudades: Villa Lirio / Villa Orquídea / Puerto Nube / Puerto Viento.",
    "Aerolíneas: Aerolínea Brisa / Aerolínea Nube / Aerolínea Sol / Aerolínea Luna",
  ] }), { catalogs: {
    countries: ["1", "2"].flatMap((id) => [
      { id: id + "island", name: "Isla de Luz", cities: ["Villa Lirio", "Villa Orquídea"] },
      { id: id + "valley", name: "Valle Dorado", cities: [] },
    ]),
    airlines: ["1", "2"].flatMap((id) => [
      { id: id + "breeze", name: "Aerolínea Brisa" },
      { id: id + "cloud", name: "Aerolínea Nube" },
    ]),
    hotelCategories: [],
  } }).blocks;
  expect(general.issues.filter(({ code }) => code.startsWith("catalog_")).map(({ code, field, detail }) =>
    [code, field, detail])).toEqual([
    ["catalog_ambiguous", "countries", "Isla de Luz, Valle Dorado"],
    ["catalog_missing", "countries", "Isla de Plata, Valle Verde"],
    ["catalog_ambiguous", "airlines", "Aerolínea Brisa, Aerolínea Nube"],
    ["catalog_missing", "airlines", "Aerolínea Sol, Aerolínea Luna"],
    ["catalog_ambiguous", "cities", "Villa Lirio, Villa Orquídea"],
    ["catalog_missing", "cities", "Puerto Nube, Puerto Viento"],
  ]);
});

test.each([
  [["Boleto aéreo en la ruta Puerto Alba – Colina Alta – Villa Lirio // Colina Alta – Puerto Alba, vía Aerolínea Brisa en clase turista."],
    "Puerto Alba - Colina Alta - Villa Lirio - Colina Alta - Puerto Alba"],
  [["Boleto aéreo Puerto Alba – Colina Alta // Colina Alta – Puerto Alba, vía Aerolínea Brisa."],
    "Puerto Alba - Colina Alta - Puerto Alba"],
  [["Boleto aéreo Puerto Alba – Colina Alta – Puerto Alba, en clase turista.",
    "Boleto aéreo Colina Alta – Villa Lirio – Colina Alta, en clase turista, vía Aerolínea Brisa o Code share.",
    "Boleto aéreo Río Claro – Valle Hondo, vía Aerolínea Ajena."],
    "Puerto Alba - Colina Alta - Villa Lirio - Colina Alta - Puerto Alba"],
])("R3: connects the included ticket legs in travel order", (tickets, airRoute) => {
  expect(readWord(internalFormat({ tickets }), { catalogs }).blocks.general.data)
    .toMatchObject({ flightLabel: "Vuelo incluido", origin: "Puerto Alba", airRoute, airlineIds: ["airline"] });
});

test("R3: keeps the usual airline catalog issue for an unknown airline", () => {
  const block = readWord(internalFormat(), { catalogs: { ...catalogs, airlines: [] } }).blocks.general;
  expect(block.issues).toContainEqual(expect.objectContaining({ code: "catalog_missing", field: "airlines" }));
  expect(block.data).not.toHaveProperty("airlineIds");
});

test.each([
  "Boleto aéreo interno Puerto Nube – Villa Lirio vía Aerolínea Brisa.",
  "Vuelo interno Puerto Nube – Villa Lirio vía Aerolínea Brisa.",
  "Boleto aéreo Puerto Nube – Villa Lirio (doméstico), vía Aerolínea Brisa.",
])("R3: ignores a domestic ticket when it is the only ticket (%s)", (ticket) => {
  const { data } = readWord(internalFormat({ tickets: [ticket] }), { catalogs }).blocks.general;
  expect(data).not.toHaveProperty("flightLabel");
  expect(data).not.toHaveProperty("airRoute");
  expect(data).not.toHaveProperty("origin");
  expect(data).not.toHaveProperty("airlines");
});

test("R3: uses only the international ticket even if a domestic leg can extend the route", () => {
  const { data } = readWord(internalFormat({ tickets: [
    "Boleto aéreo Puerto Alba – Villa Lirio vía Aerolínea Brisa.",
    "Boleto aéreo en la ruta Villa Lirio – Colina Alta (vuelo interno), vía Aerolínea Nube.",
  ] }), { catalogs }).blocks.general;
  expect(data).toMatchObject({
    flightLabel: "Vuelo incluido", airRoute: "Puerto Alba - Villa Lirio", origin: "Puerto Alba", airlines: ["Aerolínea Brisa"],
  });
});

test("R4: uses the unlabelled duration and reports both values when it differs", () => {
  const header = ["MTPE: 845321", "SENDEROS DE LUZ", "09 DIAS & 07 NOCHES", "I\tPAÍS:\tValle Dorado."];
  const result = readWord(internalFormat({ header }));
  expect(result.blocks.general.data).toMatchObject({ days: 9, nights: 7, countries: ["Valle Dorado"] });
  expect(result.issues).toContainEqual(expect.objectContaining({ code: "duration_mismatch", detail: expect.stringMatching(/9.*3/) }));
});

test.each(["Notas importantes:", "Notas:", ""])("R5: keeps labels inside the day and cuts off notes and legal text", (itineraryNotes) => {
  const { itinerary, includes, excludes } = readWord(internalFormat({ itineraryNotes })).blocks;
  expect(itinerary.data).toHaveLength(3);
  expect(itinerary.data[0].body).toBe([
    "Paseo por los jardines.", "Incluye: Guía local", "Inicio: 09:00h", "Nota: Llevar abrigo.",
    "EXCURSIÓN OPCIONAL: Invernadero.", "TOURS OPCIONALES:", "Visita vespertina al vivero.",
  ].join("\n"));
  const lastBody = itineraryNotes ? "Traslado de regreso." : "Traslado de regreso.\nLa última visita se confirma durante el viaje.";
  expect(itinerary.data[2]).toEqual({ day: 3, title: "VILLA LIRIO – PUERTO ALBA", body: lastBody });
  expect(includes.data).toHaveLength(4);
  expect(includes.data.at(-1)?.body).toBe("Nota: El traslado es compartido.");
  expect(excludes.data.map(({ body }) => body)).toEqual(["Bebidas durante las comidas", "Nota: Consulta el precio del equipaje."]);
});

test("R6–R8: aggregates separate room minima, supplements in cents and tariff notes", () => {
  const { rates, supplements, notes } = readWord(internalFormat({
    rateColumns: ["FECHA DE SALIDA", "FECHA DE RETORNO", "DOBLE / TRIPLE", "SENCILLA", "Niño 3-8.99 años"],
    rateRows: [
      ["\t8 de abril", "10 abril", "USD 1,000.10", "1.400,15", "900"],
      ["18 abril", "20 abril", "1,200.30", "1,600.35", "1,100.20"],
      ["28 abril", "30 abril", "1,500.10", "2,000.15", "1,400"],
      ["SUPLEMENTO CATEGORÍA PLATA", "", "USD 95", "USD 175", "USD 95"],
      ["HABITACIONES DBL TWIN/MAT Y TPL:\nLa asignación se confirma al reservar."],
      ["TPL:\nConsultar disponibilidad."],
      ["Tarifa: Válida hasta la primavera.\nLas cunas se solicitan por adelantado."],
    ],
  }), { today: "2026-12-01" }).blocks;
  expect(rates.data).toEqual([
    { label: "Doble", amount: 1000.1 }, { label: "Triple", amount: 1000.1 },
    { label: "Sencilla", amount: 1400.15 }, { label: "Niño (3 - 8.99 años)", amount: 900 },
  ]);
  expect(supplements.data).toEqual([
    { label: "Hab. Doble/Triple/Sencilla/Niño", amount: 200.2 },
    { label: "Hab. Doble/Triple/Niño", amount: 500 }, { label: "Hab. Sencilla", amount: 600 },
    { label: "Suplemento Categoría Plata · Hab. Doble/Triple/Niño", amount: 95 },
    { label: "Suplemento Categoría Plata · Hab. Sencilla", amount: 175 },
  ]);
  expect(notes.data).toEqual([
    { kind: "tarifa", body: "Habitaciones DBL TWIN/MAT y TPL: La asignación se confirma al reservar." },
    { kind: "tarifa", body: "TPL: Consultar disponibilidad." },
    { kind: "tarifa", body: "Tarifa: Válida hasta la primavera." },
    { kind: "tarifa", body: "Las cunas se solicitan por adelantado." },
    { kind: "tarifa", body: "Tarifas vigentes hasta el último día del mes." },
    { kind: "tarifa", body: "Precios por viajero." },
    { kind: "suplemento", body: "Los suplementos se suman a la tarifa base en algunas fechas de salida." },
  ]);
});

test("R8: collects only notes below the rates table and combines labels with their next paragraph", () => {
  const { notes } = readWord(internalFormat({
    beforeRateTable: ["Importes preliminares."],
    afterRateTable: [
      "Abril: 08, 18", "08/04, 18/04", "RESERVAS DBL:", "Confirmar con la oficina.",
      "La tarifa vence el 18 de abril.", "SALIDAS:", "Junio: 01, 20",
    ],
  })).blocks;
  expect(notes.data.filter(({ kind }) => kind === "tarifa")).toEqual([
    { kind: "tarifa", body: "Reservas DBL: Confirmar con la oficina." },
    { kind: "tarifa", body: "La tarifa vence el 18 de abril." },
  ]);
});

test.each([false, true])("R6–R10: combined date range with optional explicit triple (%s)", (triple) => {
  const { blocks, issues } = readWord(internalFormat({
    rateColumns: ["FECHA SALIDA – FECHA DE RETORNO", "DOBLE", ...(triple ? ["TRIPLE"] : []), "SENCILLA"],
    rateRows: [
      ["28 diciembre — 30 diciembre", "USD 750", ...(triple ? ["USD 650"] : []), "USD 800"],
      ["09 de enero – 11 de enero", "USD 750", ...(triple ? ["USD 650"] : []), "USD 800"],
      ["09 enero - 11 enero", "USD 750", ...(triple ? ["USD 650"] : []), "USD 800"],
    ],
    departures: ["Diciembre: 28", "Enero: 09"],
  }), { today: "2026-12-28" });
  expect(blocks.rates.data).toEqual([
    { label: "Doble", amount: 750 }, ...(triple ? [{ label: "Triple", amount: 650 }] : []),
    { label: "Sencilla", amount: 800 },
  ]);
  expect(blocks.supplements.data).toEqual([]);
  expect(blocks.notes.data.some(({ kind }) => kind === "suplemento")).toBe(false);
  expect(blocks.departures.data).toEqual([
    { date: "2026-12-28", priceDouble: 750 }, { date: "2027-01-09", priceDouble: 750 },
    { date: "2028-01-09", priceDouble: 750 },
  ]);
  expect(blocks.departures.issues).toEqual([
    expect.objectContaining({ code: "departure_year", detail: "2027-01-09" }),
    expect.objectContaining({ code: "departure_year", detail: "2028-01-09", row: 3 }),
  ]);
  expect(issues).toEqual([]);
});

test("R10: a vertically merged date belongs only to the row that states it", () => {
  const bytes = internalFormat({
    rateColumns: ["Salida", "Doble"],
    rateRows: [["28/12", "USD 99"], ["CONTINUATION", "USD 112"], ["03/01", "USD 99"]],
    departures: [],
  });
  const document = updateDocumentXml(bytes, (xml) => xml.replace(/<w:tc>.*?<\/w:tc>/g, (cell) => {
    if (cell.includes(">28/12<")) return cell.replace("<w:tc>", '<w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr>');
    if (cell.includes(">CONTINUATION<")) return "<w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc>";
    return cell;
  }));
  const { departures } = readWord(document, { today: "2026-12-01" }).blocks;
  expect(departures.data).toEqual([
    { date: "2026-12-28", priceDouble: 99 }, { date: "2027-01-03", priceDouble: 99 },
  ]);
});

test("R9 and R10: handles the same day with a different price, invalid dates and return discrepancies", () => {
  const result = readWord(internalFormat({
    rateColumns: ["FECHA DE SALIDA", "FECHA DE RETORNO", "DOBLE", "SENCILLA"],
    rateRows: [
      ["12 setiembre", "15 septiembre", "USD 510", "USD 760"],
      ["12 de septiembre", "14 setiembre", "USD 520", "USD 760"],
      ["31 noviembre", "02 diciembre", "USD 530", "USD 760"],
      ["20 noviembre", "22 noviembre", "", "USD 760"],
      ["21 noviembre", "31 noviembre", "USD 530", "USD 760"],
    ],
    departures: ["Septiembre: 12, 20", "Noviembre: 20"],
  }), { today: "2026-09-13" });
  expect(result.blocks.departures.data).toEqual([
    { date: "2027-09-12", priceDouble: 510 }, { date: "2028-09-12", priceDouble: 520 },
  ]);
  expect(result.blocks.departures.issues).toEqual(expect.arrayContaining([
    expect.objectContaining({ code: "departure_year", detail: "2028-09-12" }),
    expect.objectContaining({ code: "departure_mismatch", detail: expect.stringContaining("20/09") }),
    expect.objectContaining({ code: "departure_return", detail: expect.stringMatching(/el Word indica el regreso el 15 \S+ 2027 y con los días de la cabecera sería el 14 \S+ 2027\./) }),
    expect.objectContaining({ code: "invalid", field: "date", row: 3 }),
    expect.objectContaining({ code: "missing", field: "priceDouble", row: 4 }),
    expect.objectContaining({ code: "invalid", field: "returnDate", row: 5 }),
  ]));
  expect(result.issues).not.toContainEqual(expect.objectContaining({ code: "departure_dates" }));
});

test("R9 and R10: leap days use a valid year and unusable dates retain the CSV issue", () => {
  const leap = readWord(internalFormat({
    rateRows: [["29 febrero", "02 marzo", "USD 530", "", ""]], departures: ["Febrero: 29"],
  }), { today: "2025-03-01" });
  expect(leap.blocks.departures.data).toEqual([{ date: "2028-02-29", priceDouble: 530 }]);
  const invalid = readWord(internalFormat({
    rateRows: [["30 febrero", "02 marzo", "USD 530", "", ""]], departures: [],
  }), { today: "2025-03-01" });
  expect(invalid.blocks.departures.data).toEqual([]);
  expect(invalid.issues).toContainEqual(expect.objectContaining({ code: "departure_dates" }));
});

test("R11: keeps optional packages, lines, seasons and rows without a price", () => {
  const { tours } = readWord(internalFormat({ tourRows: [
    ["PAQUETE 02 - 2029\nDel 01/09  al 10/09", "Vivero\nMirador\nPaseo por el río", "USD 42\n*********\nUSD 49\nSEP, NOV"],
    ["Puentes de   piedra", "Traslado incluido.", "Por confirmar"],
  ] })).blocks;
  expect(tours.data).toEqual([
    { name: "PAQUETE 02 - 2029 Del 01/09 al 10/09", body: "Vivero\nMirador\nPaseo por el río", amount: 42 },
    { name: "PAQUETE 02 - 2029 Del 01/09 al 10/09 (SEP, NOV)", body: "Vivero\nMirador\nPaseo por el río", amount: 49 },
    { name: "Puentes de piedra", body: "Traslado incluido.", amount: null },
  ]);
  expect(tours.issues).toEqual([expect.objectContaining({ field: "amount", row: 2 })]);
});

test.each([
  ["Adulto USD 25 / Niño USD 14", "Adulto", "Niño"],
  ["Adulto USD 25\nNiño USD 14", "Adulto", "Niño"],
  ["USD 25 adulto / 14 niño", "adulto", "niño"],
  ["USD 25/14 niño", "", "niño"],
])("R11: associates each qualifier with its own price in %s", (price, adult, child) => {
  const { tours } = readWord(internalFormat({ tourRows: [["Mirador", "Recorrido", price]] })).blocks;
  expect(tours.data.map(({ name, amount }) => [name, amount])).toEqual([
    [adult ? `Mirador (${adult})` : "Mirador", 25], [`Mirador (${child})`, 14],
  ]);
  expect(tours.issues).toEqual([]);
});

test("R11: retains both amounts in an explicitly priced range", () => {
  const { tours } = readWord(internalFormat({ tourRows: [["Mirador", "Recorrido", "USD 275 – USD 350 (MAY, JUN)"]] })).blocks;
  expect(tours.data.map(({ name, amount }) => [name, amount])).toEqual([
    ["Mirador", 275], ["Mirador (MAY, JUN)", 350],
  ]);
  expect(tours.issues).toEqual([]);
});

test.each(["(15 ENE – 02 MAR)", "15 ENE – 02 MAR"])("wraps the tour price dates once: %s", (dates) => {
  const { tours } = readWord(internalFormat({ tourRows: [["Mirador", "Recorrido", `USD 350 ${dates}`]] })).blocks;
  expect(tours.data).toEqual([{ name: "Mirador (15 ENE – 02 MAR)", body: "Recorrido", amount: 350 }]);
});

test("R11: preserves dates and counts as text and flags an ambiguous second amount", () => {
  const { tours } = readWord(internalFormat({ tourRows: [
    ["Vivero", "Recorrido", "USD 33\nNiños de 4 a 10 años / 19/08 / mínimo 2 pasajeros"],
    ["Mirador", "Recorrido", "USD 37 / 14 especial"],
    ["Río", "Recorrido", "Adulto USD 25 Niño USD 14"],
  ] })).blocks;
  expect(tours.data.map(({ name, amount }) => [name, amount])).toEqual([
    ["Vivero (Niños de 4 a 10 años 19/08 mínimo 2 pasajeros)", 33],
    ["Mirador (14 especial)", 37],
    ["Río (Adulto)", 25],
  ]);
  expect(tours.issues).toEqual([
    expect.objectContaining({ code: "tour_price_review", field: "amount", row: 2 }),
    expect.objectContaining({ code: "tour_price_review", field: "amount", row: 3 }),
  ]);
});

test("R12: resolves a unique hotel country, keeps ambiguous cities and groups review issues", () => {
  const { hotels } = readWord(internalFormat({ hotelRows: [
    ["Villa Lirio\n(Nov – May)", "/ Posada de los Sauces    /   Posada del Valle", "Superior"],
    ["Puerto Nube", "Casa Brisa", "Especial"],
    ["Puerto Viento", "Casa Sol", "Especial"],
    ["Ésta es la relación de los hoteles previstos."],
  ] }), { catalogs: {
    ...catalogs,
    countries: catalogs.countries.map((country) => ({ ...country, cities: [...country.cities, "Puerto Nube"] })),
  } }).blocks;
  expect(hotels.data).toEqual([
    { city: "Villa Lirio (Nov – May)", hotel: "Posada de los Sauces / Posada del Valle", hotelCategory: "Superior", country: "Isla de Luz", countryId: "island" },
    { city: "Puerto Nube", hotel: "Casa Brisa", hotelCategory: "Especial", country: "" },
    { city: "Puerto Viento", hotel: "Casa Sol", hotelCategory: "Especial", country: "" },
  ]);
  expect(hotels.issues).toEqual(expect.arrayContaining([
    expect.objectContaining({ code: "catalog_missing", field: "hotelCategory", detail: "Superior, Especial" }),
    expect.objectContaining({ field: "country", detail: "Puerto Nube, Puerto Viento" }),
  ]));
  expect(hotels.issues).toHaveLength(2);
});

test("R13: reads requirements, payment and cancellation up to the legal section", () => {
  const { conditions } = readWord(internalFormat()).blocks;
  expect(conditions.data).toEqual([
    { kind: "requisito", body: "Presentar identificación vigente." },
    { kind: "condicion", body: "Al confirmar: USD 80" },
    { kind: "condicion", body: "Veinte días antes: Pagar el saldo." },
    { kind: "condicion", body: "Se aplica un cargo administrativo." },
    { kind: "condicion", body: "PAGO TOTAL: Se entrega un recibo." },
    { kind: "condicion", body: "Una semana antes: Se cobra la reserva." },
    { kind: "condicion", body: "Avisar con antelación." },
    { kind: "condicion", body: "Cambios de Fecha: Según disponibilidad." },
    { kind: "condicion", body: "Solicitar el cambio por escrito." },
  ]);
});

test("R13: recognizes a plural payment heading as the start of conditions", () => {
  const { sections } = wordSections([
    { text: "Condiciones de pagos en la oficina", heading: false },
    { text: "Solicitar un recibo.", heading: false },
  ], checkTime);
  expect(conditionCandidate(sections.conditions, checkTime).data).toEqual([
    { kind: "condicion", body: "Solicitar un recibo." },
  ]);
});

test.each(["Requisitos", "Requisitos:", "I\tREQUISITOS DE VIAJE"])("R1 and R13: opens the requirements block with %s", (heading) => {
  const bytes = updateDocumentXml(internalFormat(), (xml) => xml.replace("REQUISITOS INDISPENSABLES PARA LA RESERVACIÓN", heading));
  expect(readWord(bytes).blocks.conditions.data[0]).toEqual({ kind: "requisito", body: "Presentar identificación vigente." });
});

test("R13: skips paragraph insurance coverage until the next heading and keeps conditions that mention insurance", () => {
  const { sections } = wordSections([
    ...[
      "Condiciones de pago", "Confirmar el seguro antes de abonar.", "Cobertura del seguro:",
      "Equipaje: El plan cubre la mochila.", "Detalle de asistencia", "Políticas de cancelación",
      "Comunicar por escrito.", "Seguro de viaje", "Cobertura adicional.", "Hoteles previstos",
    ].map((text) => ({ text, heading: false })),
    [["Ciudad", "Hotel", "Categoría"], ["Pueblo Alto", "Posada del Pino", "Superior"]],
  ], checkTime);
  expect(conditionCandidate(sections.conditions, checkTime).data).toEqual([
    { kind: "condicion", body: "Confirmar el seguro antes de abonar." },
    { kind: "condicion", body: "Comunicar por escrito." },
  ]);
  expect(sections.hotels).toHaveLength(1);
});

test("R13: joins short labels to their text and preserves labels before headings or at the end", () => {
  const listIntro = "El cambio anticipado de horario se tramita con las siguientes condiciones:";
  const { data } = conditionCandidate([
    { text: "Identificación:", heading: false },
    { text: "Presentar el carné vigente.", heading: false },
    { text: "Autorizaciones:", heading: false },
    { text: "Condiciones de pagos en la oficina", heading: false },
    { text: "Abonos:", heading: false },
    { text: "Se recibe el saldo en ventanilla.", heading: false },
    { text: "Reglas:", heading: false },
    { text: listIntro, heading: false },
    { text: "Presentar la solicitud por escrito.", heading: false },
    { text: "Cambios:", heading: false },
    { text: "Atención en sucursal", heading: true },
    { text: "Observaciones:", heading: false },
  ], checkTime);
  expect(data).toEqual([
    { kind: "requisito", body: "Identificación: Presentar el carné vigente." },
    { kind: "requisito", body: "Autorizaciones:" },
    { kind: "condicion", body: "Abonos: Se recibe el saldo en ventanilla." },
    { kind: "condicion", body: "Reglas:" },
    { kind: "condicion", body: listIntro },
    { kind: "condicion", body: "Presentar la solicitud por escrito." },
    { kind: "condicion", body: "Cambios:" },
    { kind: "condicion", body: "Atención en sucursal" },
    { kind: "condicion", body: "Observaciones:" },
  ]);
});
