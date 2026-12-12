import { expect, test } from "vitest";
import { parseTable, splitItinerary } from "./paste";

test("R15: splitItinerary splits by «Día 1» / «DÍA 2:» headers, keeps the title and joins the body", () => {
  const text = "Día 1 Lima - Madrid\nVuelo nocturno.\r\n\nDÍA 2: Madrid\nLlegada.\nTraslado al hotel.\ndia 3 - Toledo\n";
  expect(splitItinerary(text)).toEqual({
    days: [
      { day: 1, title: "Lima - Madrid", body: "Vuelo nocturno." },
      { day: 2, title: "Madrid", body: "Llegada.\nTraslado al hotel." },
      { day: 3, title: "Toledo", body: "" },
    ],
    invalid: [],
  });
});

test("R15: text before the first «Día N» header is flagged with its line and not kept", () => {
  expect(splitItinerary("Itinerario\n\nDía 1: Cusco\nCity tour.")).toEqual({
    days: [{ day: 1, title: "Cusco", body: "City tour." }],
    invalid: [{ line: 1, text: "Itinerario" }],
  });
  expect(splitItinerary("Sin encabezados\nDía 0 tampoco\nDía 367 fuera")).toEqual({
    days: [],
    invalid: [
      { line: 1, text: "Sin encabezados" },
      { line: 2, text: "Día 0 tampoco" },
      { line: 3, text: "Día 367 fuera" },
    ],
  });
  expect(splitItinerary("")).toEqual({ days: [], invalid: [] });
});

test("R15: out-of-range «Día N» headers after a valid day are flagged without contaminating the previous day", () => {
  expect(splitItinerary("Día 1: Lima\nDía 367: Cusco")).toEqual({
    days: [{ day: 1, title: "Lima", body: "" }],
    invalid: [{ line: 2, text: "Día 367: Cusco" }],
  });
  expect(splitItinerary("Día 1: Lima\nVuelo.\nDía 0: Previa\nDetalle inválido.\nDía 367: Cusco\n\nDía 2: Arequipa\nLlegada.")).toEqual({
    days: [
      { day: 1, title: "Lima", body: "Vuelo." },
      { day: 2, title: "Arequipa", body: "Llegada." },
    ],
    invalid: [
      { line: 3, text: "Día 0: Previa" },
      { line: 4, text: "Detalle inválido." },
      { line: 5, text: "Día 367: Cusco" },
    ],
  });
});

test.each([
  ["tab", "Doble\t1499.00\nTriple\t1399.00"],
  ["semicolon", "Doble; 1499.00\nTriple ;1399.00"],
  ["comma", "Doble,1499.00\r\nTriple,1399.00\n"],
])("R15: parseTable reads a %s-separated table into editable rows", (_, text) => {
  expect(parseTable(text)).toEqual({ rows: [["Doble", "1499.00"], ["Triple", "1399.00"]], invalid: [] });
});

test("R15: the tab wins over ; and , inside cells, and ; over ,", () => {
  expect(parseTable("España\tMadrid\tNH; Collection\t4*, ciudad").rows).toEqual([["España", "Madrid", "NH; Collection", "4*, ciudad"]]);
  expect(parseTable("Doble;1.499,00").rows).toEqual([["Doble", "1.499,00"]]);
});

test("R15: lines with another cell count or an empty cell are flagged and not kept; blank lines are skipped", () => {
  const text = "Doble\t1499\n\nsolo texto\nTriple\t\nSimple\t1599\textra\nCuádruple\t1299";
  expect(parseTable(text)).toEqual({
    rows: [["Doble", "1499"], ["Cuádruple", "1299"]],
    invalid: [
      { line: 3, text: "solo texto" },
      { line: 4, text: "Triple\t" },
      { line: 5, text: "Simple\t1599\textra" },
    ],
  });
  // With the block's column count, a short first line is invalid too.
  expect(parseTable("Doble\nTriple\t1399", 2)).toEqual({ rows: [["Triple", "1399"]], invalid: [{ line: 1, text: "Doble" }] });
});
