import { expect, test } from "vitest";
import {
  COLUMNS, EMPTY_FILTERS, activeFilterCount, filterRows, footerTotals, groupStock, leadDays, monthStarts, sortRows, stockStats, toCsv, zoneColor,
} from "./model";
import { operationRow } from "./test-row";

const rows = [
  operationRow(),
  operationRow({
    departureId: "dep-2", mtpe: "MTPE-0202", programName: "Japón Imperial", zone: { id: "zone-as", name: "Asia" },
    airline: { iata: "LA", name: "LATAM" }, date: "2027-01-20", type: "tarifa_publicada", guaranteed: 9, sold: 9, available: 0,
    status: "vendido", alertLevel: null, webVisible: false, webLabel: "No visible en web",
  }),
  operationRow({
    departureId: "dep-3", mtpe: "MTPE-0303", programName: "Turquía Mágica", zone: null, airline: null, date: "2027-02-01",
    opState: "cerrada", status: "cerrada", alertLevel: null, sold: 2, available: 18, internalPrice: null,
  }),
  operationRow({ departureId: "dep-4", mtpe: "MTPE-0404", programName: "Egipto", date: "2027-03-05", status: "reduccion", opState: "reduccion", alertLevel: "red" }),
];

test.each([
  ["Medio Oriente", "#fdb913"],
  ["Europa", "#005baa"],
  ["Caribe", "#32bcad"],
  ["Sur América", "#50b848"],
  ["Asia", "#b8292f"],
  ["Centro América", "#a6ce39"],
  ["Estados Unidos", "#32327f"],
  ["África", "#e07e27"],
  ["Canadá", "#ed1b34"],
  ["Cruceros", "#94b0be"],
  ["México", "#a6ce39"],
  ["SUR AMERICA", "#50b848"],
  ["sur américa", "#50b848"],
  ["Suramérica", "#50b848"],
  ["  Medio \t Oriente  ", "#fdb913"],
  ["Sudamérica", "#50b848"],
  ["Centroamérica", "#a6ce39"],
  ["Crucero", "#94b0be"],
])("returns the MTPE bar color for %s", (zone, color) => {
  expect(zoneColor(zone)).toBe(color);
});

test.each(["Por confirmar", "Desconocida", "constructor", "__proto__"])("uses gray for %s", (zone) => {
  expect(zoneColor(zone)).toBe("#687b95");
});

test("filters search accent-insensitively over MTPE, program, zone, route and airline", () => {
  expect(filterRows(rows, { ...EMPTY_FILTERS, search: "japon" }).rows.map(({ departureId }) => departureId)).toEqual(["dep-2"]);
  expect(filterRows(rows, { ...EMPTY_FILTERS, search: "latam" }).rows).toHaveLength(1);
  expect(filterRows(rows, { ...EMPTY_FILTERS, search: "0303" }).rows).toHaveLength(1);
});

test("visible filters (zone, airline, month, status) and «Más filtros» (type, alert, from, to, web)", () => {
  const ids = (filters: Partial<typeof EMPTY_FILTERS>) => filterRows(rows, { ...EMPTY_FILTERS, ...filters }).rows.map(({ departureId }) => departureId);
  expect(ids({ zone: "Asia" })).toEqual(["dep-2"]);
  expect(ids({ zone: "Por confirmar" })).toEqual(["dep-3"]);
  expect(ids({ airline: "Iberia" })).toEqual(["dep-1", "dep-4"]);
  expect(ids({ month: "2027-02" })).toEqual(["dep-1", "dep-3"]);
  expect(ids({ status: "vendido" })).toEqual(["dep-2"]);
  expect(ids({ status: "available" })).toEqual(["dep-1", "dep-4"]);
  expect(ids({ status: "closed-group" })).toEqual(["dep-3"]);
  expect(ids({ type: "tarifa_publicada" })).toEqual(["dep-2"]);
  expect(ids({ urgency: "red" })).toEqual(["dep-4"]);
  expect(ids({ from: "2027-02-01", to: "2027-02-28" })).toEqual(["dep-1", "dep-3"]);
  expect(ids({ public: "hidden" })).toEqual(["dep-2"]);
  expect(ids({ public: "visible" })).toEqual(["dep-1", "dep-3", "dep-4"]);
});

test.each([
  ["estandar", "dep-1"], ["confort", "dep-2"], ["plus", "dep-3"], ["none", "dep-4"],
])("category %s scopes both stock and grid rows", (tier, id) => {
  const departures = [
    operationRow({ tier: "estandar" }),
    operationRow({ departureId: "dep-2", tier: "confort" }),
    operationRow({ departureId: "dep-3", tier: "plus" }),
    operationRow({ departureId: "dep-4", tier: null }),
  ];
  const filters = { ...EMPTY_FILTERS, tier };
  const result = filterRows(departures, filters);
  expect(result.scoped.map((row) => row.departureId)).toEqual([id]);
  expect(result.rows.map((row) => row.departureId)).toEqual([id]);
  expect(activeFilterCount(filters)).toBe(1);
  expect(filterRows(departures, EMPTY_FILTERS).rows).toEqual(departures);
});

test("the stock cards read the rows before the status filter", () => {
  const { scoped, rows: shown } = filterRows(rows, { ...EMPTY_FILTERS, status: "vendido" });
  expect(scoped).toHaveLength(4);
  expect(shown).toHaveLength(1);
  expect(stockStats(scoped)).toEqual({ total: 4, available: 2, sold: 1, closed: 1, empty: 0 });
});

test("count legend counts active filters", () => {
  expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
  expect(activeFilterCount({ ...EMPTY_FILTERS, search: "x", zone: "Asia" })).toBe(2);
});

test("sort by any column, both directions, ties by date; month separators only when sorted by date", () => {
  const byDate = sortRows(rows, { key: "date", direction: 1 });
  expect(byDate.map(({ departureId }) => departureId)).toEqual(["dep-2", "dep-3", "dep-1", "dep-4"]);
  expect(monthStarts(byDate)).toEqual(new Set(["dep-2", "dep-3", "dep-4"]));
  expect(sortRows(rows, { key: "free", direction: -1 }).map(({ departureId }) => departureId)).toEqual(["dep-3", "dep-1", "dep-4", "dep-2"]);
  expect(sortRows(rows, { key: "name", direction: 1 }).map(({ programName }) => programName)).toEqual(["Egipto", "Europa Clásica", "Japón Imperial", "Turquía Mágica"]);
  expect(sortRows(rows, { key: "fare", direction: 1 })[0].departureId).toBe("dep-3");
});

test("sorts Cantidad PT numbers numerically and codes consistently in both directions", () => {
  const values = ["AB12-X", "10", "0045", "2", "AB2-X"];
  const data = values.map((ptQty) => operationRow({ ptQty }));
  expect(sortRows(data, { key: "ptQty", direction: 1 }).map(({ ptQty }) => ptQty))
    .toEqual(["2", "10", "0045", "AB2-X", "AB12-X"]);
  expect(sortRows(data, { key: "ptQty", direction: -1 }).map(({ ptQty }) => ptQty))
    .toEqual(["AB12-X", "AB2-X", "0045", "10", "2"]);
});

test("exports the displayed PT quantity with leading zeros and protects it from CSV formulas", () => {
  const columns = COLUMNS.filter(({ id }) => id === "ptQty");
  const [column] = columns;
  const data = ["AB12-X", "0045", "4", "=1+2", null].map((ptQty) => operationRow({ ptQty }));
  expect(data.map(column.value)).toEqual(["AB12-X", "0045", "4", "=1+2", "—"]);
  expect(toCsv(data, columns)).toBe(`\uFEFF"Cantidad PT"\r\n"AB12-X"\r\n"0045"\r\n"4"\r\n"'=1+2"\r\n"—"`);
});

test("stock by zone and airline add departures, sold seats and the available seats in operation", () => {
  expect(groupStock(rows, "zone", "2027-01-01")).toEqual([
    { key: "europa", name: "Europa", departures: 2, sold: 10, available: 30 },
    { key: "asia", name: "Asia", departures: 1, sold: 9, available: 0 },
    { key: "por confirmar", name: "Por confirmar", departures: 1, sold: 2, available: 0 },
  ]);
  expect(groupStock(rows, "airline", "2027-01-01").map(({ name }) => name)).toEqual(["Iberia", "LATAM", "Por confirmar"]);
});

test("totals footer adds the departures in operation (both types), not the closed or past ones", () => {
  expect(footerTotals(rows, "2027-01-01")).toEqual({ guaranteed: 49, sold: 19, available: 30 });
  expect(footerTotals(rows, "2027-02-05")).toEqual({ guaranteed: 40, sold: 10, available: 30 });
});

test("lead days come back from the computed deadline", () => {
  expect(leadDays("2027-02-10", "2027-01-01")).toBe(40);
  expect(leadDays("2027-02-10", null)).toBeNull();
});

test("R9 CSV: visible columns, «;», UTF-8 BOM, quoted cells and formula-injection guard, no passenger data", () => {
  const columns = COLUMNS.filter(({ id }) => ["code", "name", "tier", "date", "free", "pt"].includes(id));
  const csv = toCsv([
    operationRow({ programName: "=HYPERLINK(\"x\")", tier: "confort", pt: "+1", mtpe: "@MT" }),
    operationRow({ programName: "-5", tier: null, pt: "\tTab", mtpe: "\rCR" }),
  ], columns);
  expect(csv.startsWith("﻿")).toBe(true);
  const [header, first, second] = csv.slice(1).split("\r\n");
  expect(header).toBe('"MTPE";"Programa";"Categoría";"Salida";"Disp.";"PT"');
  expect(first).toBe(`"'@MT";"'=HYPERLINK(""x"")";"Confort";"10 feb. 2027";"15";"'+1"`);
  expect(second).toBe(`"'\rCR";"'-5";"—";"10 feb. 2027";"15";"'\tTab"`);
  const allColumns = toCsv([operationRow()], COLUMNS).split("\r\n")[0];
  expect(allColumns).not.toMatch(/pasajero|pasaporte|nacimiento/i);
  expect(COLUMNS.map(({ id }) => id)).toEqual([
    "code", "zone", "name", "tier", "airline", "date", "type", "fare", "airDue", "current", "sold", "free", "status", "urgency",
    "duration", "pt", "ptQty", "ptDue",
  ]);
});
