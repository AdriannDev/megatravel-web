import { readFileSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { strToU8, unzipSync, zipSync } from "fflate";
import { expect, test } from "vitest";
import { readWord, type WordBlockId, type WordCatalogs, type WordPreview } from "./word";

const fixture = readFileSync(new URL("./fixtures/anonymized-program.docx", import.meta.url));
const wordNs = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const document = (body: string) => '<w:document xmlns:w="' + wordNs + '"><w:body>' + body + "</w:body></w:document>";
const paragraph = (body: string) => "<w:p><w:r><w:t>" + body + "</w:t></w:r></w:p>";
const pkg = (xml: string, extra: Record<string, Uint8Array> = {}) =>
  zipSync({ ...unzipSync(fixture), "word/document.xml": strToU8(xml), ...extra });

const catalogs: WordCatalogs = {
  countries: [{ id: "country", name: "República Nube", iso2: "RN", cities: ["Villa Ámbar", "Puerto Nube"] }],
  airlines: [{ id: "airline", name: "Aerolínea Aurora", iata: "AU" }],
  hotelCategories: [{ id: "category", name: "Superior" }],
};

test("extrae los bloques del Word sintético con datos aptos para revisar", () => {
  const result = readWord(fixture, { catalogs });
  expect(result.issues.map((issue) => issue.code)).toEqual(["departure_dates"]);
  expect(result.blocks).toEqual({
    general: {
      confidence: "Revisar", issues: [expect.objectContaining({ code: "flight_label_review", field: "flightLabel" })], data: {
        mtpeCode: 990011, title: "Circuito del Bosque Ámbar", days: 3, nights: 2,
        recorrido: "Villa Ámbar – Puerto Nube", cities: ["Villa Ámbar", "Puerto Nube"],
        countries: ["República Nube"], airlines: ["Aerolínea Aurora"], airRoute: "VAM – PNU",
        countryIds: ["country"], airlineIds: ["airline"],
      },
      source: { title: "Circuito del Bosque Ámbar", cities: ["Villa Ámbar", "Puerto Nube"], flightLabel: "AU 011" },
    },
    includes: { confidence: "Alta", issues: [], data: [{ kind: "incluye", body: "Traslado al hotel" }, { kind: "incluye", body: "Desayuno" }] },
    excludes: { confidence: "Alta", issues: [], data: [{ kind: "no_incluye", body: "Bebidas" }] },
    itinerary: {
      confidence: "Alta", issues: [], data: [
        { day: 1, title: "Llegada", body: "Encuentro en Villa Ámbar.\nPaseo por el jardín." },
        { day: 2, title: "Sendero", body: "Caminata por el bosque." },
        { day: 3, title: "Regreso", body: "Traslado a Puerto Nube." },
      ],
    },
    hotels: {
      confidence: "Alta", issues: [], data: [
        { country: "República Nube", city: "Villa Ámbar", hotel: "Hotel Luciérnaga", hotelCategory: "Superior", countryId: "country", hotelCategoryId: "category" },
      ],
    },
    rates: {
      confidence: "Alta", issues: [], data: [
        { label: "Habitación doble", amount: 1250.5 }, { label: "Habitación sencilla", amount: 1480.25 },
      ],
    },
    ...Object.fromEntries(["supplements", "notes", "departures", "tours", "conditions"].map((id) => [
      id, { confidence: "No detectado", issues: [expect.objectContaining({ code: "not_detected" })], data: [] },
    ])),
  });
});

test("021 R9 y R10: conserva el destino libre y manda un vuelo sin equivalencia a revisión", () => {
  const result = readWord(pkg(document([
    "Título: Bosque Ámbar", "Destino: Villa Ámbar y Puerto Nube", "Vuelo: Incluye vuelo si hay disponibilidad",
  ].map(paragraph).join(""))), { catalogs });
  expect(result.blocks.general).toMatchObject({
    confidence: "Revisar", data: { destination: "Villa Ámbar y Puerto Nube" },
    source: { flightLabel: "Incluye vuelo si hay disponibilidad" },
  });
  expect(result.blocks.general.data).not.toHaveProperty("flightLabel");
  expect(result.blocks.general.issues).toContainEqual(expect.objectContaining({ field: "flightLabel" }));
});

test.each([
  ["Vuelo incluido", "Vuelo incluido"],
  ["INCLÚYE  vuelo", "Vuelo incluido"],
  ["Vuelo no incluido", "Vuelo no incluido"],
  ["No incluye vuelo", "Vuelo no incluido"],
])("021 R10: normaliza la equivalencia de vuelo %s", (source, flightLabel) => {
  const result = readWord(pkg(document(paragraph(`Vuelo: ${source}`))), { catalogs });
  expect(result.blocks.general).toMatchObject({ data: { flightLabel }, source: { flightLabel: source } });
  expect(result.blocks.general.issues).not.toContainEqual(expect.objectContaining({ field: "flightLabel" }));
});

test("021 R7: presenta el título y las ciudades con la grafía que se guardará después de resolver catálogos", () => {
  const resolved = readWord(pkg(document([
    "Título: TOUR   DE LA NUBE", "Países: NU", "Ciudades: VILLA AMBAR", "Aerolíneas: AU",
  ].map(paragraph).join(""))), { catalogs: {
    ...catalogs,
    countries: [{ id: "country", name: "República Nube", iso2: "NU", cities: ["VILLA ÁMBAR"] }],
    airlines: [{ id: "airline", name: "Aerolínea Aurora", iata: "AU" }],
  } });
  expect(resolved.blocks.general.data).toMatchObject({
    title: "Tour de la Nube", cities: ["Villa Ámbar"], countries: ["República Nube"],
    airlines: ["Aerolínea Aurora"], countryIds: ["country"], airlineIds: ["airline"],
  });
  expect(resolved.blocks.general.source).toEqual({ title: "TOUR   DE LA NUBE", cities: ["VILLA AMBAR"] });
});

test("conserva los rótulos y no asigna referencias de catálogo ambiguas", () => {
  const result = readWord(fixture, { catalogs: {
    countries: [...catalogs.countries, { id: "other", name: "Republica Nube", iso2: "OT", cities: ["Villa Ámbar"] }],
    airlines: [{ id: "airline", name: "Otra" }], hotelCategories: [],
  } });
  expect(result.blocks.general).toMatchObject({
    confidence: "Revisar", data: { countries: ["República Nube"], airlines: ["Aerolínea Aurora"] },
    issues: [
      { code: "flight_label_review", field: "flightLabel" },
      { code: "catalog_ambiguous", field: "countries" }, { code: "catalog_missing", field: "airlines" },
      { code: "catalog_ambiguous", field: "cities" },
    ],
  });
  expect(result.blocks.general.data).not.toHaveProperty("countryIds");
  expect(result.blocks.hotels.data[0]).not.toHaveProperty("hotelCategoryId");
  expect(result.blocks.hotels.issues).toContainEqual(expect.objectContaining({ field: "hotelCategory", detail: "Superior" }));
});

test("omite las propuestas restringidas cuando el rol no permite editarlas", () => {
  const result = readWord(fixture, { allowRates: false, allowDepartures: false, catalogs });
  expect(result.blocks.general.data).toHaveProperty("mtpeCode", 990011);
  for (const id of ["hotels", "rates", "supplements", "notes", "departures"]) {
    expect(result.blocks).toHaveProperty(id, {
      confidence: "No detectado", issues: [expect.objectContaining({ code: "forbidden" })], data: [],
    });
  }
});

test("marca los datos faltantes y descarta un MTPE contradictorio", () => {
  const result = readWord(pkg(document(["MTPE: 990011", "Título: Sendero", "Código MTPE: 990012", "Días: 0"].map(paragraph).join(""))));
  expect(result.blocks.general).toMatchObject({ confidence: "Revisar", data: { title: "Sendero" } });
  expect(result.blocks.general.data).not.toHaveProperty("mtpeCode");
  expect(result.blocks.general.issues).toContainEqual(expect.objectContaining({ code: "ambiguous", field: "mtpeCode" }));
  expect(result.blocks.excludes).toMatchObject({ confidence: "No detectado", data: [] });
});

test("detecta un rótulo seguido de su valor y una sección vacía", () => {
  const result = readWord(pkg(document(
    ["Título", "Circuito Ficticio", "MTPE 990011", "Duración: 2 días y 1 noche", "Incluye", "Desayuno", "No incluye"].map(paragraph).join(""),
  )));
  expect(result.blocks.general.data).toMatchObject({ title: "Circuito Ficticio", mtpeCode: 990011, days: 2, nights: 1 });
  expect(result.blocks.includes.data).toEqual([{ kind: "incluye", body: "Desayuno" }]);
  expect(result.blocks.excludes.confidence).toBe("No detectado");
});

test("mapea una tabla de itinerario y señala los días duplicados", () => {
  const table = (rows: string[][]) => "<w:tbl>" + rows.map((row) =>
    "<w:tr>" + row.map((cell) => "<w:tc>" + paragraph(cell) + "</w:tc>").join("") + "</w:tr>").join("") + "</w:tbl>";
  const result = readWord(pkg(document(table([
    ["Día", "Título", "Descripción"], ["1", "Llegada", "Recepción"], ["1", "Otro", "Otro texto"], ["2", "Tour", "Visita"],
  ]))));
  expect(result.blocks.itinerary).toMatchObject({
    confidence: "Revisar", data: [{ day: 2, title: "Tour", body: "Visita" }], issues: [{ code: "ambiguous", field: "day" }],
  });
});

test("no propone importes sin USD explícito y no convierte otra moneda", () => {
  const xml = document(paragraph("Tarifas") +
    "<w:tbl><w:tr><w:tc>" + paragraph("Concepto") + "</w:tc><w:tc>" + paragraph("Importe") +
    "</w:tc></w:tr><w:tr><w:tc>" + paragraph("Doble") + "</w:tc><w:tc>" + paragraph("$ 900") +
    "</w:tc></w:tr><w:tr><w:tc>" + paragraph("Simple") + "</w:tc><w:tc>" + paragraph("EUR 900") + "</w:tc></w:tr></w:tbl>");
  expect(readWord(pkg(xml)).blocks.rates).toMatchObject({
    confidence: "No detectado", data: [], issues: [
      { code: "currency", row: 1 }, { code: "currency", row: 2 },
    ],
  });
});

test("ignora objetos, partes de documentos incrustados y relaciones externas", () => {
  const links = document(paragraph("Incluye") +
    '<w:object>' + paragraph("No extraer objeto") + '</w:object>' +
    '<w:p><w:hyperlink xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId1">' +
    "<w:r><w:t>Texto visible</w:t></w:r></w:hyperlink></w:p>");
  const extra = {
    "word/embeddings/object.xml": strToU8("<malformed>"),
    "word/_rels/document.xml.rels": strToU8('<Relationships><Relationship Id="rId1" Target="https://example.invalid" TargetMode="External"/></Relationships>'),
    "word/header1.xml": strToU8("<malformed>"),
  };
  expect(readWord(pkg(links, extra)).blocks.includes.data).toEqual([{ kind: "incluye", body: "Texto visible" }]);
});

test.each([
  ["contenedor ilegible", () => strToU8("Word"), "invalid_zip"],
  ["ZIP incompleto", () => fixture.subarray(0, -22), "invalid_zip"],
  ["paquete sin OOXML", () => zipSync({ "word/document.xml": strToU8(document("")) }), "invalid_document"],
  ["etiquetas XML sin cerrar", () => pkg("<w:document>"), "invalid_xml"],
  ["DTD", () => pkg("<!DOCTYPE document>" + document("")), "invalid_xml"],
  ["raíz ajena a Word", () => pkg("<document/>"), "invalid_document"],
  ["macro", () => pkg(document(""), { "word/vbaProject.bin": new Uint8Array() }), "macros"],
  ["OOXML cifrado en contenedor compuesto", () => Uint8Array.of(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1), "encrypted"],
  ["257 entradas", () => zipSync(Object.fromEntries(Array.from({ length: 257 }, (_, i) => [i, new Uint8Array()]))), "entry_limit"],
  ["archivo mayor de 10 MiB", () => new Uint8Array(10 * 1024 * 1024 + 1), "file_limit"],
  ["parte superior a 8 MiB", () => pkg(document(" ".repeat(8 * 1024 * 1024))), "xml_limit"],
  ["total XML superior a 16 MiB", () => {
    const parts = unzipSync(fixture);
    for (const name of ["[Content_Types].xml", "_rels/.rels", "word/document.xml"]) {
      const original = new TextDecoder().decode(parts[name]);
      parts[name] = strToU8(original + " ".repeat(6 * 1024 * 1024));
    }
    return zipSync(parts);
  }, "xml_limit"],
] as const)("devuelve un error recuperable por %s", (_name, bytes, code) => {
  expect(() => readWord(bytes())).toThrow(expect.objectContaining({ code }));
});

test("respeta el plazo de análisis durante el recorrido", () => {
  let checks = 0;
  expect(() => readWord(fixture, { deadline: 3, now: () => checks++ })).toThrow(expect.objectContaining({ code: "timeout" }));
});

const privateDir = process.env.CI ? undefined : process.env.IMPORT_WORD_FIXTURES_DIR;
test.skipIf(!privateDir)("contrasta muestras privadas y publica solo recuentos", () => {
  const counts = { samples: 0, blocks: 0, inputs: 0, unreadable: 0, confidence: 0, data: 0 };
  const inside = (dir: string, path: string) => {
    const part = relative(dir, path);
    return !isAbsolute(part) && part !== ".." && !part.startsWith(".." + sep);
  };
  try {
    const dir = realpathSync(privateDir!);
    if (inside(realpathSync("."), dir)) throw new Error();
    // expectations.json: [{ file, blocks: { <id>: { confidence?, data? } } }]
    const manifest = realpathSync(resolve(dir, "expectations.json"));
    if (!inside(dir, manifest)) throw new Error();
    const cases: { file: string; blocks: Partial<Record<WordBlockId, { confidence?: unknown; data?: unknown }>> }[] =
      JSON.parse(readFileSync(manifest, "utf8"));
    for (const { file, blocks } of cases) {
      counts.samples++;
      try {
        const path = realpathSync(resolve(dir, file));
        if (!inside(dir, path)) throw new Error();
        const { blocks: actual }: WordPreview = readWord(readFileSync(path));
        for (const [id, expectation] of Object.entries(blocks)) {
          counts.blocks++;
          const block = actual[id as WordBlockId];
          if (expectation.confidence !== undefined && expectation.confidence !== block?.confidence) counts.confidence++;
          if (expectation.data !== undefined && !matchesPrivateExpectation(block?.data, expectation.data)) counts.data++;
        }
      } catch {
        counts.unreadable++;
      }
    }
    if (!counts.samples || !counts.blocks) counts.inputs++;
  } catch {
    counts.inputs++;
  }
  console.log(JSON.stringify(counts));
  expect([counts.inputs, counts.unreadable, counts.confidence, counts.data]).toEqual([0, 0, 0, 0]);
});

function matchesPrivateExpectation(actual: unknown, expected: unknown): boolean {
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length &&
      expected.every((value, i) => matchesPrivateExpectation(actual[i], value));
  }
  if (expected === null || typeof expected !== "object") return actual === expected;
  return actual !== null && typeof actual === "object" && !Array.isArray(actual) &&
    Object.entries(expected).every(([key, value]) => matchesPrivateExpectation((actual as Record<string, unknown>)[key], value));
}
