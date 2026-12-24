import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { cruiseLines, programListItems, programs, settings, stateChanges } from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import type { Action } from "./permissions";
import { resolveEmbedUrl } from "./embed";
import { safeHttpsUrl } from "./format";
import { addDays } from "./time";
import { formatTitle } from "./title-case";

// Server-only. Spec 002 R6, R9 (ADR-005) and R13. Callers check permissions first (permissions.ts).

export type ContentError = { error: "conflict" | "forbidden" | "validation" };
export const VALIDATION: ContentError = { error: "validation" };
export const CONFLICT: ContentError = { error: "conflict" };

export const programColumns = {
  id: programs.id,
  mtpeCode: programs.mtpeCode,
  state: programs.state,
  title: programs.title,
  days: programs.days,
  nights: programs.nights,
  destination: programs.destination,
  tier: programs.tier,
  cities: programs.cities,
  flightLabelTyped: programs.flightLabelTyped,
  airRoute: programs.airRoute,
  bookingUrl: programs.bookingUrl,
  descriptionUrl: programs.descriptionUrl,
  reelUrl: programs.reelUrl,
  reelCaption: programs.reelCaption,
  origin: programs.origin,
  hotelNotes: programs.hotelNotes,
  rateNotes: programs.rateNotes,
  supplementNotes: programs.supplementNotes,
  useGlobalConditions: programs.useGlobalConditions,
  legalNotice: programs.legalNotice,
  relatedSubtitle: programs.relatedSubtitle,
  embedUrl: programs.embedUrl,
  cruiseLineId: programs.cruiseLineId,
  newBadgeEnabled: programs.newBadgeEnabled,
  newBadgeLabel: programs.newBadgeLabel,
  newBadgeEndsOn: programs.newBadgeEndsOn,
  version: programs.version,
  createdAt: programs.createdAt,
  updatedAt: programs.updatedAt,
  createdBy: programs.createdBy,
  updatedBy: programs.updatedBy,
};

type ProgramRow = typeof programs.$inferInsert;
type Editable = Pick<
  ProgramRow,
  | "title" | "days" | "nights" | "destination" | "tier" | "cities" | "flightLabelTyped" | "airRoute"
  | "bookingUrl" | "descriptionUrl" | "reelUrl" | "reelCaption" | "hotelNotes" | "rateNotes" | "supplementNotes"
  | "useGlobalConditions" | "legalNotice" | "relatedSubtitle" | "embedUrl" | "origin" | "cruiseLineId"
  | "newBadgeEnabled" | "newBadgeLabel" | "newBadgeEndsOn"
>;
export type ProgramInput = Partial<Editable>;
export type NewProgram = Pick<ProgramRow, "mtpeCode"> & Editable;
type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
/** R13: the MTPE code given on create is already used by another program; nothing is written. */
const DUPLICATE_CODE = { error: "DUPLICATE_CODE" } as const;

const INVALID = Symbol("invalid");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const integer = (min: number) => (value: unknown) => // max: PostgreSQL integer (columns and version), else 22003
  Number.isInteger(value) && (value as number) >= min && (value as number) <= 2_147_483_647 ? (value as number) : INVALID;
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

/** Ordered text rows from the editor, trimmed and nonempty. */
export function textList(value: unknown): string[] | null {
  if (!Array.isArray(value) || Array.from(value).some((line) => nonEmpty(line) === INVALID)) return null;
  return value.map((line: string) => line.trim());
}

const list = (value: unknown) => textList(value) ?? INVALID;
const flag = (value: unknown) => typeof value === "boolean" ? value : INVALID;
const href = (value: unknown) => {
  const url = optional(value);
  return typeof url === "string" ? safeHttpsUrl(url) ? url : INVALID : url;
};

type InputFields = Omit<Editable, "flightLabelTyped"> & { flightLabel: Editable["flightLabelTyped"] };
const FIELDS: { [K in keyof InputFields]-?: (value: unknown) => InputFields[K] | typeof INVALID } = {
  title: nonEmpty,
  days: integer(1),
  nights: integer(0),
  destination: optional,
  tier: (value) => {
    const tier = optional(value);
    return tier === null ? null : programs.tier.enumValues.find((option) => option === tier) ?? INVALID;
  },
  cities: list,
  flightLabel: (value) => value === null || value === "Vuelo incluido" || value === "Vuelo no incluido" ? value : INVALID,
  airRoute: optional,
  bookingUrl: href,
  descriptionUrl: href,
  reelUrl: href,
  reelCaption: optional,
  hotelNotes: list,
  rateNotes: list,
  supplementNotes: list,
  useGlobalConditions: flag,
  legalNotice: optional,
  relatedSubtitle: optional,
  embedUrl: optional,
  origin: optional,
  cruiseLineId: nullableId,
  newBadgeEnabled: flag,
  newBadgeLabel: (value) => {
    const label = optional(value);
    return label !== INVALID && label !== null && label.length > 30 ? INVALID : label;
  },
  newBadgeEndsOn: (value) => (value === null || isBadgeEndDate(value) ? value : INVALID),
};
const CREATE_FIELDS = {
  ...FIELDS,
  mtpeCode: integer(1),
  embedUrl: (value: unknown) => {
    const url = optional(value);
    return typeof url === "string" && "error" in resolveEmbedUrl(url) ? INVALID : url;
  },
};
const REQUIRED_ON_CREATE = ["mtpeCode", "title", "days", "nights"] as const;

async function missingCruiseLine(tx: DbTx, cruiseLineId: ProgramInput["cruiseLineId"]) {
  if (!cruiseLineId) return false;
  const [found] = await tx.select({ id: cruiseLines.id }).from(cruiseLines).where(eq(cruiseLines.id, cruiseLineId)).for("key share");
  return !found;
}

export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
export const isVersion = (value: unknown): value is number => integer(1)(value) !== INVALID;

/** Validates editor data by hand (no zod, as in login). Unknown keys are rejected. */
export function parseProgramInput(raw: unknown, mode: "create"): NewProgram | null;
export function parseProgramInput(raw: unknown, mode: "update"): ProgramInput | null;
export function parseProgramInput(raw: unknown, mode: "create" | "update"): ProgramInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const input: Record<string, unknown> = {};
  const fields: Record<string, (value: unknown) => unknown> = mode === "create" ? CREATE_FIELDS : FIELDS;
  for (const [key, value] of Object.entries(raw)) {
    if (!Object.hasOwn(fields, key)) return null;
    const parsed = fields[key](value);
    if (parsed === INVALID) return null;
    input[key === "flightLabel" ? "flightLabelTyped" : key] = parsed;
  }
  if (mode === "create" ? REQUIRED_ON_CREATE.some((key) => !(key in input)) : Object.keys(input).length === 0) return null;
  return input;
}

/** Creates the draft with snapshots of the current default notes and conditions (015 R4). */
export function createProgram(input: NewProgram, actor: string, options?: { tx?: DbTx; preserveNotes?: boolean }) {
  const run = async (tx: DbTx) => {
    if (await missingCruiseLine(tx, input.cruiseLineId)) return VALIDATION;
    let notes: Pick<ProgramRow, "hotelNotes" | "rateNotes" | "supplementNotes"> = {};
    let conditions: string[] = [];
    let fields = input;
    if (!options?.preserveNotes) {
      const [templates] = await tx.select({
        hotelNotes: settings.defaultHotelNotes,
        rateNotes: settings.defaultRateNotes,
        supplementNotes: settings.defaultSupplementNotes,
        conditions: settings.defaultConditions,
      }).from(settings).where(eq(settings.id, 1));
      if (!templates) throw new Error("createProgram: settings row is missing");
      ({ conditions, ...notes } = templates);
      fields = {
        ...input,
        title: formatTitle(input.title),
        ...(input.cities === undefined ? {} : { cities: input.cities.map(formatTitle) }),
      };
    }
    const data = { ...notes, ...fields, state: "borrador" as const, version: 1, createdBy: actor, updatedBy: actor };
    // Drizzle's table insert includes every schema column. Keep retired columns out of the SQL while 0015 retains them.
    const columns = (Object.keys(data) as (keyof typeof data)[]).filter((key) => data[key] !== undefined);
    const names = columns.map((key) => sql.identifier(programColumns[key].name));
    const values = columns.map((key) => sql.param(data[key], programColumns[key]));
    const { rows } = await tx.execute(sql`
      insert into ${programs} (${sql.join(names, sql`, `)})
      values (${sql.join(values, sql`, `)})
      on conflict (${sql.identifier(programs.mtpeCode.name)}) do nothing
      returning ${programs.id}, ${programs.mtpeCode} as "mtpeCode", ${programs.version}
    `);
    const created: Pick<typeof programs.$inferSelect, "id" | "mtpeCode" | "version"> | undefined = rows[0];
    if (!created) return DUPLICATE_CODE;
    if (conditions.length > 0) {
      await tx.insert(programListItems).values(conditions.map((body, position) => ({
        programId: created.id, kind: "condicion" as const, body, position, createdBy: actor, updatedBy: actor,
      })));
    }
    await recordCmsAudit(tx, { entity: "program", entityId: created.id, actor,
      action: options?.preserveNotes ? "clonacion" : "alta",
      summary: { fields: options?.preserveNotes ? ["blocks"] : Object.keys(input) } });
    return created;
  };
  return options?.tx ? run(options.tx) : getDb().transaction(run);
}

export function writeProgram(tx: DbTx, id: string, version: number, input: ProgramInput & Pick<ProgramRow, "state">, actor: string) {
  return tx.update(programs).set({ ...input, updatedBy: actor, version: sql`${programs.version} + 1` })
    .where(and(eq(programs.id, id), eq(programs.version, version))).returning({ version: programs.version });
}

/** ADR-005: writes only if `version` is still current; otherwise nothing changes and the result is a conflict. */
export function updateProgram(id: string, version: number, input: ProgramInput, actor: string) {
  return getDb().transaction(async (tx) => {
    const { embedUrl, title, cities } = input;
    const changes = { ...input };
    const legacyEmbed = typeof embedUrl === "string" && "error" in resolveEmbedUrl(embedUrl);
    if (legacyEmbed || title !== undefined || cities !== undefined) {
      const [current] = await tx.select({ embedUrl: programs.embedUrl, title: programs.title, cities: programs.cities })
        .from(programs).where(and(eq(programs.id, id), eq(programs.version, version)));
      if (!current) return CONFLICT;
      // General saves can include untouched fields in the same submission.
      if (legacyEmbed) {
        if (embedUrl !== current.embedUrl?.trim()) return VALIDATION;
        delete changes.embedUrl;
      }
      if (title !== undefined) {
        if (title === current.title.trim()) delete changes.title;
        else changes.title = formatTitle(title);
      }
      if (cities !== undefined) {
        const shownCities = current.cities.map((city) => city.trim()).filter(Boolean);
        if (JSON.stringify(cities) === JSON.stringify(shownCities)) delete changes.cities;
        else changes.cities = cities.map(formatTitle);
      }
    }
    if (await missingCruiseLine(tx, input.cruiseLineId)) return VALIDATION;
    const [updated] = await writeProgram(tx, id, version, changes, actor);
    if (!updated) return CONFLICT;
    await recordCmsAudit(tx, { entity: "program", entityId: id, actor, action: "cambio",
      summary: { fields: Object.keys(changes) } });
    return updated;
  });
}

const NOTE_TEMPLATES = {
  hotelNotes: settings.defaultHotelNotes,
  rateNotes: settings.defaultRateNotes,
  supplementNotes: settings.defaultSupplementNotes,
};
const TEMPLATE_ACTIONS = {
  hotelNotes: "rates.write", rateNotes: "rates.write", supplementNotes: "rates.write",
  conditions: "programs.write", legalNotice: "programs.write",
} as const satisfies Record<string, Action>;
type TemplateTarget = keyof typeof TEMPLATE_ACTIONS;

export function isTemplateTarget(target: unknown): target is TemplateTarget {
  return typeof target === "string" && Object.hasOwn(TEMPLATE_ACTIONS, target);
}

export function templateAction(target: TemplateTarget) {
  return TEMPLATE_ACTIONS[target];
}

export function restoreProgramTemplate(id: string, version: number, target: TemplateTarget, actor: string) {
  return getDb().transaction(async (tx) => {
    let input: ProgramInput;
    if (target === "conditions") input = { useGlobalConditions: true };
    else if (target === "legalNotice") input = { legalNotice: null };
    else {
      const [current] = await tx.select({ notes: NOTE_TEMPLATES[target] }).from(settings).where(eq(settings.id, 1));
      if (!current) throw new Error("restoreProgramTemplate: settings row is missing");
      input = { [target]: current.notes };
    }
    const [updated] = await writeProgram(tx, id, version, input, actor);
    if (!updated) return CONFLICT;
    await recordCmsAudit(tx, { entity: "program", entityId: id, actor, action: "restauracion", summary: { fields: [target] } });
    return updated;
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
    const [updated] = await writeProgram(tx, id, current.version, { state }, actor);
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
