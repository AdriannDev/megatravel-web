import { expect, test } from "vitest";
import { internalFormat } from "./fixtures/internal-format";
import { readWord } from "./word";
import { wordDocument } from "./word/document";
import { readWordPackage } from "./word/package";
import { wordSections } from "./word/sections";

const checkTime = () => {};
const catalogs = {
  countries: [
    { id: "island", name: "Isla de Luz", cities: ["Villa Lirio"] },
    { id: "valley", name: "Valle Dorado", cities: ["Xi’el"] },
  ],
  airlines: [{ id: "airline", name: "Aerolínea Brisa" }],
  hotelCategories: [],
};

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
        expect.objectContaining({ text: "POLÍTICAS DE CANCELACIÓN" }),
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

test("R3: internal flights alone do not propose an included ticket", () => {
  const { data } = readWord(internalFormat({ tickets: [] })).blocks.general;
  expect(data).not.toHaveProperty("flightLabel");
  expect(data).not.toHaveProperty("airRoute");
  expect(data).not.toHaveProperty("origin");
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
