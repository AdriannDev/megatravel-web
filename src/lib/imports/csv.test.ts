import { expect, test } from "vitest";
import { CSV_HEADERS, encodeCsv, parseCsv } from "./csv";

const bytes = (text: string) => new TextEncoder().encode(text);
const programHeader = "mtpe;titulo;dias;noches;destino";

test("021 R6: even an empty category column requires a new program template", () => {
  expect(parseCsv("programs", bytes("mtpe;titulo;dias;noches;destino;categoria\n1;Valle Ámbar;2;1;;")))
    .toMatchObject({ error: { code: "INVALID_HEADER", line: 1, message: expect.stringMatching(/categoria.*plantilla/i) } });
});

test("accepts a BOM, CRLF, quotes, tildes, multiline fields and a trailing empty record", () => {
  const csv = '\ufeff' + programHeader + '\r\n1;"Perú; ""Cusco""\r\ny Puno";3;2;\r\n;;;;\r\n';
  expect(parseCsv("programs", bytes(csv))).toMatchObject({
    rows: [{ line: 2, cells: { mtpe: "1", titulo: 'Perú; "Cusco"\r\ny Puno' } }],
  });
});

test("resolves reordered headers and preserves quoted decimal commas with the comma separator", () => {
  const csv = "mtpe,fecha_salida,salida_id,version,precio_doble,precio_anterior,cupo_inicial,mostrar_cupo,dias_antes_retiro,condicion_precio\n"
    + '1,11/03/2027,,,"2499,50",,0,Sí,,\n';
  expect(parseCsv("departures", bytes(csv))).toMatchObject({
    rows: [{ line: 2, cells: { mtpe: "1", fecha_salida: "11/03/2027", precio_doble: "2499,50", mostrar_cupo: "Sí" } }],
  });
});

test.each([
  ['mtpe;titulo;dias;noches;destino;destino', "INVALID_HEADER"],
  ['mtpe;titulo;dias;noches;destino;extra', "INVALID_HEADER"],
  [programHeader + '\n1;"Sin cerrar', "INVALID_CSV"],
  [programHeader + '\n1;"Texto"extra;2;1;;', "INVALID_CSV"],
  [programHeader + '\n1;Antes"después;2;1;;', "INVALID_CSV"],
])("rejects malformed CSV or an invalid header %j", (csv, code) => {
  expect(parseCsv("programs", bytes(csv))).toMatchObject({ error: { code } });
});

test("reports the first physical line of a wrong-width record and the next record", () => {
  expect(parseCsv("programs", bytes(programHeader + '\n1;"Dos\nlíneas";2\n2;Otro;5;4;'))).toMatchObject({
    rows: [{ line: 2, cells: null }, { line: 4, cells: { mtpe: "2" } }],
  });
});

test("rejects invalid UTF-8 rather than replacing invalid bytes", () => {
  expect(parseCsv("programs", new Uint8Array([0xc3, 0x28]))).toMatchObject({ error: { code: "INVALID_UTF8" } });
});

test.each([["departures", 500], ["programs", 100]] as const)("enforces the %s row cap", (dataset, limit) => {
  const header = CSV_HEADERS[dataset];
  const row = header.map(() => "0").join(";");
  const csv = header.join(";") + "\n" + (row + "\n").repeat(limit);
  expect(parseCsv(dataset, bytes(csv))).toMatchObject({ rows: expect.arrayContaining([{ line: limit + 1, cells: expect.any(Object) }]) });
  expect(parseCsv(dataset, bytes(csv + row))).toMatchObject({ error: { code: "TOO_MANY_ROWS" } });
  expect(() => encodeCsv(dataset, Array.from({ length: limit + 1 }, () => ({})))).toThrow();
});

test("accepts exactly 1 MiB and rejects one byte over", () => {
  const row = programHeader + "\n1;T;1;0;";
  const csv = row.padEnd(1024 * 1024, "x");
  expect(parseCsv("programs", bytes(csv))).toHaveProperty("rows");
  expect(parseCsv("programs", bytes(csv + "x"))).toMatchObject({ error: { code: "PAYLOAD_TOO_LARGE" } });
});

test.each(["=2+2", "+Texto", "-Texto", "@Texto", "\tTexto", "\nTexto", "  =Texto", "'Literal", "'=Literal", "''Literal"])(
  "escapes spreadsheet formulas and round-trips literal apostrophes in %j",
  (text) => {
    const csv = encodeCsv("programs", [{ mtpe: 1, titulo: text, dias: 2, noches: 1 }]);
    expect(csv).toContain("'");
    expect(parseCsv("programs", bytes(csv))).toMatchObject({ rows: [{ cells: { titulo: text } }] });
  },
);

test("writes localized editable values, BOM and CRLF, with no quota for existing departures", () => {
  const csv = encodeCsv("departures", [{ mtpe: 21, precio_doble: 301.5, mostrar_cupo: true }]);
  expect(csv).toBe("\ufeffsalida_id;version;mtpe;fecha_salida;precio_doble;precio_anterior;cupo_inicial;mostrar_cupo;dias_antes_retiro;condicion_precio\r\n;;21;;301,50;;;Sí;;\r\n");
});
