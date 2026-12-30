export const CSV_HEADERS = {
  departures: ["salida_id", "version", "mtpe", "fecha_salida", "precio_doble", "precio_anterior", "cupo_inicial",
    "mostrar_cupo", "dias_antes_retiro", "condicion_precio"],
  programs: ["mtpe", "titulo", "dias", "noches", "destino"],
} as const;
export const CSV_MAX_BYTES = 1024 * 1024;
const ROW_LIMIT = { departures: 500, programs: 100 };
const EDITABLE_TEXT = new Set(["titulo", "destino", "condicion_precio"]);
const MONEY = new Set(["precio_doble", "precio_anterior"]);
const FORMULA_PREFIX = /^(?:\s*[=+@\-＝＋＠－]|\s*[\t\r\n])/u;

export type CsvDataset = keyof typeof CSV_HEADERS;
type CsvColumn<Dataset extends CsvDataset = CsvDataset> = (typeof CSV_HEADERS)[Dataset][number];
type CsvValue = string | boolean | number | null;
export type ParsedCsv = { dataset: CsvDataset; rows: { line: number; cells: Record<string, string> | null }[] };
type CsvErrorCode = "PAYLOAD_TOO_LARGE" | "INVALID_UTF8" | "INVALID_CSV" | "INVALID_HEADER" | "TOO_MANY_ROWS";

class CsvFormatError extends Error {
  constructor(readonly code: CsvErrorCode, message: string, readonly line?: number) {
    super(message);
  }
}

function* records(text: string, delimiter: string) {
  let line = 1;
  let firstLine = 1;
  let values: string[] = [];
  let value = "";
  let state: "start" | "plain" | "quoted" | "closed" = "start";
  const malformed = () => new CsvFormatError("INVALID_CSV", "Revisa las comillas y los saltos de línea del CSV.", firstLine);

  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (state === "quoted") {
      if (char === '"' && text[index + 1] === '"') {
        value += '"';
        index++;
      } else if (char === '"') {
        state = "closed";
      } else {
        value += char;
        if (char === "\n") line++;
      }
      continue;
    }

    if (char === delimiter) {
      values.push(value);
      value = "";
      state = "start";
    } else if (char === "\n" || (char === "\r" && text[index + 1] === "\n")) {
      if (char === "\r") index++;
      yield { line: firstLine, values: [...values, value] };
      values = [];
      value = "";
      state = "start";
      firstLine = ++line;
    } else if (char === '"' && state === "start") {
      state = "quoted";
    } else {
      if (char === '"' || char === "\r" || state === "closed") throw malformed();
      value += char;
      state = "plain";
    }
  }
  if (state === "quoted") throw malformed();
  if (values.length || state !== "start") yield { line: firstLine, values: [...values, value] };
}

const needsEscape = (value: string) => value.startsWith("'") || FORMULA_PREFIX.test(value);

function readCell(column: string, value: string) {
  return EDITABLE_TEXT.has(column) && value.startsWith("'") && needsEscape(value.slice(1)) ? value.slice(1) : value;
}

export function parseCsv(dataset: CsvDataset, data: Uint8Array): ParsedCsv | {
  error: { code: CsvErrorCode; message: string; line?: number };
} {
  if (data.byteLength > CSV_MAX_BYTES) {
    return { error: { code: "PAYLOAD_TOO_LARGE", message: "Elige un CSV de hasta 1 MiB." } };
  }
  let text: string;
  try {
    // TextDecoder consumes a leading BOM and rejects invalid sequences in fatal mode.
    text = new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return { error: { code: "INVALID_UTF8", message: "Guarda el archivo como CSV UTF-8." } };
  }
  if (text.includes("\0")) {
    return { error: { code: "INVALID_CSV", message: "El CSV contiene caracteres nulos. Guarda de nuevo el archivo." } };
  }

  try {
    const delimiter = text.split("\n", 1)[0].includes(";") ? ";" : ",";
    const input = records(text, delimiter);
    const header = input.next().value?.values ?? [];
    const expected: readonly string[] = CSV_HEADERS[dataset];
    if (dataset === "programs" && header.includes("categoria")) {
      throw new CsvFormatError("INVALID_HEADER", "La columna categoria fue retirada. Descarga la plantilla actual de programas y vuelve a previsualizar el CSV.", 1);
    }
    const required = dataset === "programs" ? expected.filter((column) => column !== "destino") : expected;
    if (new Set(header).size !== header.length || required.some((column) => !header.includes(column)) || header.some((column) => !expected.includes(column))) {
      const message = dataset === "programs"
        ? "Usa los encabezados de la plantilla de programas una vez cada uno. La columna destino es opcional."
        : "Usa todos los encabezados de la plantilla del conjunto, una vez cada uno.";
      throw new CsvFormatError("INVALID_HEADER", message, 1);
    }

    const rows: ParsedCsv["rows"] = [];
    const limit = ROW_LIMIT[dataset];
    const pending: ParsedCsv["rows"] = [];
    for (const { line, values } of input) {
      const cells = values.length === header.length
        ? Object.fromEntries(header.map((column, index) => [column, readCell(column, values[index])]))
        : null;
      if (values.every((value) => !value.trim())) {
        // Keep internal blank records as findings and ignore blank records at EOF.
        if (pending.length <= limit) pending.push({ line, cells });
        continue;
      }
      if (rows.length + pending.length >= limit) {
        throw new CsvFormatError("TOO_MANY_ROWS", "Divide el CSV en lotes de hasta " + limit + " filas.", line);
      }
      rows.push(...pending, { line, cells });
      pending.length = 0;
    }
    return { dataset, rows };
  } catch (error) {
    if (!(error instanceof CsvFormatError)) throw error;
    return { error: { code: error.code, message: error.message, line: error.line } };
  }
}

function writeCell(column: string, value: CsvValue | undefined) {
  let cell = value == null ? "" : String(value);
  if (typeof value === "boolean") cell = value ? "Sí" : "No";
  if (typeof value === "number" && MONEY.has(column)) cell = value.toFixed(2).replace(".", ",");
  if (EDITABLE_TEXT.has(column) && needsEscape(cell)) cell = "'" + cell;
  return /[;"\r\n]/.test(cell) ? '"' + cell.replaceAll('"', '""') + '"' : cell;
}

/** Pass no rows for a template. Editable exports must fit the same limits as uploads. */
export function encodeCsv<Dataset extends CsvDataset>(
  dataset: Dataset,
  rows: readonly Partial<Record<CsvColumn<Dataset>, CsvValue>>[] = [],
): string {
  const limit = ROW_LIMIT[dataset];
  if (rows.length > limit) {
    throw new CsvFormatError("TOO_MANY_ROWS", "Acota la vista a " + limit + " filas para exportar el CSV editable.");
  }
  const header: readonly CsvColumn<Dataset>[] = CSV_HEADERS[dataset];
  const lines = rows.map((row) => header.map((column) => writeCell(column, row[column])).join(";"));
  const csv = "\uFEFF" + [header.join(";"), ...lines, ""].join("\r\n");
  if (new TextEncoder().encode(csv).byteLength > CSV_MAX_BYTES) {
    throw new CsvFormatError("PAYLOAD_TOO_LARGE", "Acota la vista para exportar un CSV editable de hasta 1 MiB.");
  }
  return csv;
}
