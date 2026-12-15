import { createHash } from "node:crypto";
import { and, inArray, or, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { categories, departures, destinations, programs } from "../../db/schema";
import type { ParsedCsv } from "../imports/csv";
import type { OperationsTx } from "../operations/audit";
import { createDeparture, isQuota, parseDepartureInput, updateDeparture, type DepartureInput, type NewDeparture } from "./departures";
import { formatMtpe, parseMtpe } from "./mtpe";
import { createProgram, isDate, isId, isVersion, parseProgramInput, type NewProgram } from "./programs";
import { formatTitle } from "./title-case";

type Fields = Record<string, string | number | boolean | null>;
type ImportRow = {
  line: number;
  key: string;
  action: "create" | "update" | "unchanged" | "error";
  fields: Fields;
  previous?: Fields;
  errors: { column: string; message: string }[];
  id?: string;
  version?: number;
  href?: string;
  published?: boolean;
  state?: typeof departures.$inferSelect.state;
};
type Mutation =
  | { kind: "departure.create"; programId: string; input: NewDeparture }
  | { kind: "departure.update"; id: string; version: number; input: DepartureInput }
  | { kind: "program.create"; input: NewProgram };
type Plan = { row: ImportRow; mutation?: Mutation };
type Program = Pick<typeof programs.$inferSelect, "id" | "mtpeCode">;
type Departure = Pick<typeof departures.$inferSelect,
  "id" | "programId" | "version" | "date" | "state" | "priceDouble" | "pricePrevious" |
  "quotaVisible" | "retirementLeadDays" | "priceCondition">;
type Label = { id: string; name: string };
type Source = { row: ImportRow; cells: Record<string, string>; mtpe: number | null };
const WRITE_CONFLICT = new Error("CSV confirmation conflict");

const integer = (value: string) => /^\d+$/.test(value.trim()) ? Number(value) : NaN;
const money = (value: string) => /^\d+(?:[.,]\d{1,2})?$/.test(value.trim()) ? Number(value.replace(",", ".")) : NaN;
function flag(value: string) {
  const word = value.trim().toLowerCase();
  if (word === "sí") return true;
  if (word === "no") return false;
}
const labelKey = (value: string) => value.trim().toLowerCase();
const dateKey = (programId: string, date: string) => programId + "/" + date;
const programHref = (id: string) => "/admin/programas/" + id;

function rejectRow(row: ImportRow, column: string, message: string) {
  row.errors.push({ column, message });
  row.action = "error";
}

function readSources(csv: ParsedCsv): Source[] {
  return csv.rows.map(({ line, cells }) => {
    const mtpe = cells ? parseMtpe(cells.mtpe.trim()) : null;
    const row: ImportRow = {
      line, key: mtpe === null ? cells?.mtpe.trim() ?? "" : formatMtpe(mtpe),
      action: "create", fields: mtpe === null ? {} : { mtpe }, errors: [],
    };
    if (!cells) rejectRow(row, "fila", "Usa la misma cantidad de columnas que el encabezado.");
    else if (mtpe === null) rejectRow(row, "mtpe", "Indica un código MTPE válido.");
    return { row, cells: cells ?? {}, mtpe };
  });
}

function duplicates(keys: (string | number | null)[]) {
  const seen = new Set<string | number>();
  const repeated = new Set<string | number>();
  for (const key of keys) {
    if (key === null) continue;
    if (seen.has(key)) repeated.add(key);
    seen.add(key);
  }
  return repeated;
}

async function readPrograms(sources: Source[], tx?: OperationsTx, lock = false) {
  const codes = [...new Set(sources.flatMap(({ mtpe }) => mtpe === null ? [] : [mtpe]))];
  if (!codes.length) return new Map<number, Program>();
  const query = (tx ?? getDb()).select({ id: programs.id, mtpeCode: programs.mtpeCode })
    .from(programs).where(inArray(programs.mtpeCode, codes)).orderBy(programs.id);
  // Manual and quick creation hold SHARE on the same program until their insert commits.
  const matches = await (lock ? query.for("no key update") : query);
  return new Map(matches.map((program) => [program.mtpeCode, program]));
}

const departureFields = [
  ["precio_doble", "priceDouble", money, "Indica un precio válido con hasta dos decimales."],
  ["precio_anterior", "pricePrevious", (value: string) => value.trim().toUpperCase() === "NULO" ? null : money(value),
    "Indica un precio válido o NULO para borrarlo."],
  ["mostrar_cupo", "quotaVisible", flag, "Escribe Sí o No."],
  ["dias_antes_retiro", "retirementLeadDays", integer, "Indica un número entero de días dentro del rango permitido."],
  ["condicion_precio", "priceCondition", (value: string) => value, "Revisa el texto de la condición."],
] as const;

function departureInput(source: Source, current?: Departure) {
  const proposed: Record<string, unknown> = {};
  const previous: Fields = {};
  const { row, cells } = source;
  for (const [column, field, parse, message] of departureFields) {
    const raw = cells[column];
    if (!raw.trim() || raw === current?.[field]) continue;
    const value = parse(raw);
    const validated = parseDepartureInput({ [field]: value }, "update");
    if (!validated) {
      rejectRow(row, column, message);
      continue;
    }
    const normalized = validated[field] ?? null;
    if (current && normalized === current[field]) continue;
    row.fields[column] = normalized;
    proposed[field] = value;
    if (current) previous[column] = current[field];
  }
  if (Object.keys(previous).length) row.previous = previous;
  return proposed;
}

function readDepartureKeys(sources: Source[]) {
  return sources.map((source) => {
    const { row, cells, mtpe } = source;
    if (!("fecha_salida" in cells)) return { ...source, id: "", version: NaN, date: null, key: null };
    const id = cells.salida_id.trim().toLowerCase();
    const version = integer(cells.version);
    const rawDate = cells.fecha_salida.trim().replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1");
    const date = isDate(rawDate) ? rawDate : null;
    if (date) row.fields.fecha_salida = date;
    else rejectRow(row, "fecha_salida", "Indica una fecha válida en formato AAAA-MM-DD o DD/MM/AAAA.");
    const key = id || (mtpe !== null && date ? dateKey(String(mtpe), date) : null);
    row.key = key ?? row.key;
    return { ...source, id, version, date, key };
  });
}

async function readDepartures(keys: ReturnType<typeof readDepartureKeys>, programIds: string[], tx?: OperationsTx) {
  const ids = [...new Set(keys.map(({ id }) => id).filter(isId))];
  const dates = [...new Set(keys.flatMap(({ id, date }) => !id && date ? [date] : []))];
  if (!ids.length && !(dates.length && programIds.length)) return [];
  const query = (tx ?? getDb()).select({
    id: departures.id, programId: departures.programId, version: departures.version, date: departures.date,
    state: departures.state, priceDouble: departures.priceDouble, pricePrevious: departures.pricePrevious,
    priceCondition: departures.priceCondition, quotaVisible: departures.quotaVisible, retirementLeadDays: departures.retirementLeadDays,
  }).from(departures).where(or(
    ids.length ? inArray(departures.id, ids) : undefined,
    dates.length && programIds.length ? and(inArray(departures.programId, programIds), inArray(departures.date, dates)) : undefined,
  )).orderBy(departures.id);
  return tx ? query.for("update") : query;
}

async function planDepartures(sources: Source[], tx?: OperationsTx): Promise<Plan[]> {
  const keys = readDepartureKeys(sources);
  const programsByCode = await readPrograms(sources, tx, Boolean(tx));
  const existing = await readDepartures(keys, [...programsByCode.values()].map(({ id }) => id), tx);
  const departuresById = new Map(existing.map((departure) => [departure.id, departure]));
  const occupiedDates = new Set(existing.map(({ programId, date }) => dateKey(programId, date)));
  const repeated = duplicates(keys.map(({ key }) => key));

  return keys.map((source) => {
    const { row, cells, mtpe, id, date, version, key } = source;
    if (!("fecha_salida" in cells)) return { row };
    const program = mtpe === null ? undefined : programsByCode.get(mtpe);
    if (mtpe !== null && !program) rejectRow(row, "mtpe", "Crea primero el programa con este MTPE.");
    if (key !== null && repeated.has(key)) rejectRow(row, id ? "salida_id" : "fecha_salida", "Conserva una sola fila para esta salida.");

    if (id) {
      const current = departuresById.get(id);
      if (!current) rejectRow(row, "salida_id", "Usa el ID vigente que aparece en Exportar para editar.");
      if (!isVersion(version) || (current && current.version !== version)) {
        rejectRow(row, "version", "Usa la versión vigente que aparece en Exportar para editar.");
      }
      if (cells.cupo_inicial.trim()) rejectRow(row, "cupo_inicial", "Edita el cupo en Operaciones");
      if (current && program && program.id !== current.programId) rejectRow(row, "mtpe", "Conserva el MTPE original de la salida.");
      if (current && date && date !== current.date) rejectRow(row, "fecha_salida", "Conserva la fecha original de la salida.");
      const fields = departureInput(source, current);
      if (row.action === "error" || !current) return { row };
      Object.assign(row, { id, version, published: current.state === "publicado" });
      const input = parseDepartureInput(fields, "update");
      row.action = input ? "update" : "unchanged";
      return input ? { row, mutation: { kind: "departure.update", id, version, input } } : { row };
    }

    if (cells.version.trim()) rejectRow(row, "version", "Deja la versión vacía para dar de alta una salida.");
    if (program && date && occupiedDates.has(dateKey(program.id, date))) {
      rejectRow(row, "fecha_salida", "Ya existe una salida para este MTPE y fecha. Usa Exportar para editar y conserva el ID.");
    }
    if (!cells.precio_doble.trim()) rejectRow(row, "precio_doble", "Indica el precio doble.");
    if (!cells.mostrar_cupo.trim()) rejectRow(row, "mostrar_cupo", "Escribe Sí o No.");
    const quota = integer(cells.cupo_inicial);
    if (isQuota(quota)) row.fields.cupo_inicial = quota;
    else rejectRow(row, "cupo_inicial", "Indica el cupo inicial de 0 a 9999.");
    const fields = departureInput(source);
    if (row.action === "error" || !program || !date) return { row };
    const input = parseDepartureInput({ ...fields, date, quota }, "create");
    if (!input) throw new Error("Invalid departure plan");
    return { row, mutation: { kind: "departure.create", programId: program.id, input } };
  });
}

async function readLabels(table: typeof destinations | typeof categories, tx?: OperationsTx) {
  // Keep the set of matching labels stable through the write, including possible new matches.
  if (tx) await tx.execute(sql`LOCK TABLE ${table} IN SHARE MODE`);
  const labels = new Map<string, Label[]>();
  for (const label of await (tx ?? getDb()).select({ id: table.id, name: table.name }).from(table)) {
    const key = labelKey(label.name);
    const matches = labels.get(key);
    if (matches) matches.push(label);
    else labels.set(key, [label]);
  }
  return labels;
}

async function planPrograms(sources: Source[], tx?: OperationsTx): Promise<Plan[]> {
  const programsByCode = await readPrograms(sources, tx);
  const repeated = duplicates(sources.map(({ mtpe }) => mtpe));
  const catalogs = [
    ["destino", "destinationId", sources.some(({ cells }) => cells.destino?.trim()) ? await readLabels(destinations, tx) : undefined],
    ["categoria", "categoryId", sources.some(({ cells }) => cells.categoria?.trim()) ? await readLabels(categories, tx) : undefined],
  ] as const;
  return sources.map(({ row, cells, mtpe }) => {
    if (!("titulo" in cells)) return { row };
    const existing = mtpe === null ? undefined : programsByCode.get(mtpe);
    if (existing) {
      row.id = existing.id;
      row.href = programHref(existing.id);
      rejectRow(row, "mtpe", "Este MTPE ya existe. Abre el programa para editarlo.");
    }
    if (mtpe !== null && repeated.has(mtpe)) rejectRow(row, "mtpe", "Conserva una sola fila para este MTPE.");

    const values: Record<string, unknown> = { mtpeCode: mtpe };
    for (const [column, field, value, message] of [
      ["titulo", "title", formatTitle(cells.titulo), "Indica un título válido."],
      ["dias", "days", integer(cells.dias), "Indica un número entero de días mayor que cero."],
      ["noches", "nights", integer(cells.noches), "Indica un número entero de noches igual o mayor que cero."],
    ] as const) {
      if (parseProgramInput({ [field]: value }, "update")) {
        row.fields[column] = value;
        values[field] = value;
      } else rejectRow(row, column, message);
    }
    for (const [column, field, labels] of catalogs) {
      const key = labelKey(cells[column]);
      if (!key) continue;
      const matches = labels?.get(key);
      if (matches?.length === 1) {
        row.fields[column] = matches[0].name;
        values[field] = matches[0].id;
      } else rejectRow(row, column, "Elige una etiqueta del catálogo que tenga una única coincidencia.");
    }
    if (row.action === "error") return { row };
    const input = parseProgramInput(values, "create");
    if (!input) throw new Error("Invalid program plan");
    return { row, mutation: { kind: "program.create", input } };
  });
}

async function planImport(csv: ParsedCsv, tx?: OperationsTx) {
  const { dataset } = csv;
  const sources = readSources(csv);
  const plans = await (dataset === "departures" ? planDepartures(sources, tx) : planPrograms(sources, tx));
  const rows = plans.map(({ row }) => row);
  const counts = { create: 0, update: 0, unchanged: 0, error: 0, publishedUpdates: 0 };
  for (const { action, published } of rows) {
    counts[action]++;
    if (action === "update" && published) counts.publishedUpdates++;
  }
  const fingerprint = createHash("sha256").update(JSON.stringify({ dataset, plans })).digest("hex");
  return { dataset, plans, rows, counts, fingerprint };
}

export async function previewCsvImport(csv: ParsedCsv) {
  const { dataset, rows, counts, fingerprint } = await planImport(csv);
  return { dataset, rows, counts, fingerprint };
}

async function applyMutation({ row, mutation }: Plan, actor: string, tx: OperationsTx) {
  if (!mutation) return;
  if (mutation.kind === "program.create") {
    const created = await createProgram(mutation.input, actor, { tx });
    if ("error" in created) throw WRITE_CONFLICT;
    Object.assign(row, { id: created.id, version: created.version, state: "borrador", href: programHref(created.id) });
  } else if (mutation.kind === "departure.create") {
    const created = await createDeparture(mutation.programId, mutation.input, actor, tx);
    if ("error" in created) throw WRITE_CONFLICT;
    Object.assign(row, created, { state: "borrador" });
  } else {
    const updated = await updateDeparture(mutation.id, mutation.version, mutation.input, actor, tx);
    if ("error" in updated) throw WRITE_CONFLICT;
    row.version = updated.version;
  }
}

export async function commitCsvImport(csv: ParsedCsv, actor: string, fingerprint: string) {
  try {
    return await getDb().transaction(async (tx) => {
      const plan = await planImport(csv, tx);
      if (plan.fingerprint !== fingerprint) return { error: "conflict" } as const;
      if (plan.counts.error || (!plan.counts.create && !plan.counts.update)) return { error: "validation" } as const;
      // Concurrent program batches acquire unique keys in the same order.
      const ordered = plan.dataset === "programs"
        ? [...plan.plans].sort((a, b) => Number(a.row.fields.mtpe) - Number(b.row.fields.mtpe))
        : plan.plans;
      for (const row of ordered) await applyMutation(row, actor, tx);
      return { dataset: plan.dataset, rows: plan.rows, counts: plan.counts, publicChanged: plan.counts.publishedUpdates > 0 };
    });
  } catch (error) {
    if (error === WRITE_CONFLICT) return { error: "conflict" } as const;
    throw error;
  }
}
