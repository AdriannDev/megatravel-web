import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { cruiseLines, programs, settings, stateChanges } from "../../db/schema";
import { addDays } from "./time";

// Server-only. Spec 002 R6, R9 (ADR-005) and R13. Callers check permissions first (permissions.ts).

export type ContentError = { error: "conflict" | "forbidden" | "validation" };
export const VALIDATION: ContentError = { error: "validation" };
const CONFLICT: ContentError = { error: "conflict" };

type ProgramRow = typeof programs.$inferInsert;
type Editable = Pick<
  ProgramRow,
  | "title" | "days" | "nights" | "retirementLeadDays" | "zoneId" | "cities" | "isCruise" | "flightLabel"
  | "airRoute" | "meganetUrl" | "cafeUrl" | "featuredLabel" | "notesKeepInMind" | "notesConditions" | "embedUrl"
  | "origin" | "cruiseLineId" | "newBadgeEnabled" | "newBadgeLabel" | "newBadgeEndsOn" | "featuredPriority"
>;
export type ProgramInput = Partial<Editable>;
export type NewProgram = Omit<ProgramRow, "id" | "state" | "version" | "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;
type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
/** R13: the MTPE code given on create is already used by another program; nothing is written. */
const DUPLICATE_CODE = { error: "DUPLICATE_CODE" } as const;

const INVALID = Symbol("invalid");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const integer = (min: number) => (value: unknown) => // max: PostgreSQL integer (columns and version), else 22003
  Number.isInteger(value) && (value as number) >= min && (value as number) <= 2_147_483_647 ? (value as number) : INVALID;
const text = (value: unknown) => (typeof value === "string" ? value : INVALID);
const nonEmpty = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : INVALID);
// Optional labels and URLs: null, or a string where blank means null.
const optional = (value: unknown) =>
  value === null ? null : typeof value === "string" ? value.trim() || null : INVALID;

/** A real calendar day as `YYYY-MM-DD` (2027-02-30 is not one). */
export const isDate = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;

/**
 * Spec 013 R2: «Nuevo» end date, a real `YYYY-MM-DD` from 2000-01-01 to 2100-12-31 (Orquestador decision, T3a).
 * Checked with integer arithmetic: `Date` maps years 0–99 to 1900–1999.
 */
const isBadgeEndDate = (value: unknown): value is string => {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return year >= 2000 && year <= 2100 && daysInMonth !== undefined && day >= 1 && day <= daysInMonth;
};

const nullableId = (value: unknown) => (value === null || (typeof value === "string" && UUID.test(value)) ? value : INVALID);

const FIELDS: { [K in keyof Editable]-?: (value: unknown) => Editable[K] | typeof INVALID } = {
  title: nonEmpty,
  days: integer(1),
  nights: integer(0),
  retirementLeadDays: integer(0),
  zoneId: nullableId,
  cities: (value) =>
    Array.isArray(value) && value.every((city) => nonEmpty(city) !== INVALID) ? value.map((city: string) => city.trim()) : INVALID,
  isCruise: (value) => (typeof value === "boolean" ? value : INVALID),
  flightLabel: optional,
  airRoute: optional,
  meganetUrl: optional,
  cafeUrl: optional,
  featuredLabel: optional,
  notesKeepInMind: text,
  notesConditions: text,
  embedUrl: optional,
  origin: optional,
  cruiseLineId: nullableId,
  // Spec 013 R2: «Nuevo» badge (label up to 30 characters) and «Destacados» priority (1 first; null is not featured).
  newBadgeEnabled: (value) => (typeof value === "boolean" ? value : INVALID),
  newBadgeLabel: (value) => {
    const label = optional(value);
    return label !== INVALID && label !== null && label.length > 30 ? INVALID : label;
  },
  newBadgeEndsOn: (value) => (value === null || isBadgeEndDate(value) ? value : INVALID),
  featuredPriority: (value) => (value === null ? null : integer(1)(value)),
};
// R13: on create the company's MTPE code is required (Board decision, MEG-93) and the notes come from the global
// templates; the code is not editable afterwards.
const TEMPLATE_FIELDS = ["notesKeepInMind", "notesConditions"];
const CREATE_FIELDS = {
  ...Object.fromEntries(Object.entries(FIELDS).filter(([key]) => !TEMPLATE_FIELDS.includes(key))),
  mtpeCode: integer(1),
};
const REQUIRED_ON_CREATE = ["mtpeCode", "title", "days", "nights"] as const;

// A missing cruise line is `validation`, not a redacted FK error; KEY SHARE blocks its deletion until commit.
const missingCruiseLine = async (tx: DbTx, id: string | null | undefined) =>
  !!id && (await tx.select({ id: cruiseLines.id }).from(cruiseLines).where(eq(cruiseLines.id, id)).for("key share")).length === 0;

export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
export const isVersion = (value: unknown): value is number => integer(1)(value) !== INVALID;

/** Validates editor data by hand (no zod, as in login). Unknown keys are rejected. */
export function parseProgramInput(raw: unknown, mode: "create"): NewProgram | null;
export function parseProgramInput(raw: unknown, mode: "update"): ProgramInput | null;
export function parseProgramInput(raw: unknown, mode: "create" | "update"): ProgramInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const input: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    const fields: Record<string, (value: unknown) => unknown> = mode === "create" ? CREATE_FIELDS : FIELDS;
    if (!Object.hasOwn(fields, key)) return null;
    const parsed = fields[key](value);
    if (parsed === INVALID) return null;
    input[key] = parsed;
  }
  if (mode === "create" ? REQUIRED_ON_CREATE.some((key) => !(key in input)) : Object.keys(input).length === 0) return null;
  return input;
}

/** R13: stores the given MTPE code (DUPLICATE_CODE if taken, nothing written) and notes copied from the current templates (unless preserved). */
export function createProgram(input: NewProgram, actor: string, options?: { tx?: DbTx; preserveNotes?: boolean }) {
  const run = async (tx: DbTx) => {
    if (await missingCruiseLine(tx, input.cruiseLineId)) return VALIDATION;
    let notes = { notesKeepInMind: input.notesKeepInMind ?? "", notesConditions: input.notesConditions ?? "" };
    if (!options?.preserveNotes) {
      const [templates] = await tx
        .select({ keepInMind: settings.notesKeepInMindTemplate, conditions: settings.notesConditionsTemplate })
        .from(settings)
        .where(eq(settings.id, 1));
      if (!templates) throw new Error("createProgram: settings row is missing");
      notes = { notesKeepInMind: templates.keepInMind, notesConditions: templates.conditions };
    }
    const [created] = await tx
      .insert(programs)
      .values({
        ...input,
        ...notes,
        state: "borrador",
        version: 1,
        createdBy: actor,
        updatedBy: actor,
      })
      .onConflictDoNothing({ target: programs.mtpeCode })
      .returning({ id: programs.id, mtpeCode: programs.mtpeCode, version: programs.version });
    return created ?? DUPLICATE_CODE;
  };
  return options?.tx ? run(options.tx) : getDb().transaction(run);
}

/** ADR-005: writes only if `version` is still current; otherwise nothing changes and the result is a conflict. */
export function updateProgram(id: string, version: number, input: ProgramInput, actor: string) {
  return getDb().transaction(async (tx) => {
    if (await missingCruiseLine(tx, input.cruiseLineId)) return VALIDATION;
    const [updated] = await tx
      .update(programs)
      .set({ ...input, updatedBy: actor, version: sql`${programs.version} + 1` })
      .where(and(eq(programs.id, id), eq(programs.version, version)))
      .returning({ version: programs.version });
    return updated ?? CONFLICT;
  });
}

export const MANUAL_STATES = ["publicado", "retirado"] as const;

/** R6: manual retire or republish; ADR-005 version check on write, then logged in state_changes as `manual`. */
export function setProgramState(id: string, state: (typeof MANUAL_STATES)[number], reason: string, actor: string) {
  return getDb().transaction(async (tx) => {
    const [current] = await tx
      .select({ state: programs.state, version: programs.version })
      .from(programs)
      .where(eq(programs.id, id))
      .for("update");
    if (!current) return CONFLICT;
    if (current.state === state) return VALIDATION;
    const [updated] = await tx
      .update(programs)
      .set({ state, updatedBy: actor, version: sql`${programs.version} + 1` })
      .where(and(eq(programs.id, id), eq(programs.version, current.version)))
      .returning({ version: programs.version });
    if (!updated) return CONFLICT;
    await tx.insert(stateChanges).values({
      entity: "program",
      entityId: id,
      fromState: current.state,
      toState: state,
      reason,
      source: "manual",
      actor,
      createdBy: actor,
      updatedBy: actor,
    });
    return updated;
  });
}
