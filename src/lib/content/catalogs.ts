import { and, asc, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import { isSafeObjectKey } from "../media/validate";
import { assertCan } from "./permissions";
import { type ContentError, VALIDATION, isId, textList } from "./programs";
import { formatTitle } from "./title-case";

// Server-only. Spec 009 R16 (RF-67): create or rename catalog entries; deleting goes through delete.ts. The audited actor
// is the session holding taxonomies.write (otherwise ForbiddenError). Flags and logos are own copies (spec 005 R4): flag_key and logo_key hold the object_key of an image in
// media_assets of folder paises_banderas or aerolineas, never third-party URLs.

const CONFLICT: ContentError = { error: "conflict" };
const INVALID = Symbol("invalid");
type Field = (value: unknown) => unknown;

const name: Field = (value) => (typeof value === "string" && value.trim() ? value.trim() : INVALID);
// Optional codes: null clears; stored upper-case so "it" and "IT" are the same (unique) code.
const code = (pattern: RegExp): Field => (value) =>
  value === null ? null : typeof value === "string" && pattern.test(value.trim()) ? value.trim().toUpperCase() : INVALID;
const color: Field = (value) => (value === null || (typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value)) ? value : INVALID);
const cities: Field = (value) => textList(value) ?? INVALID;
const city: Field = (value) => (value === null ? null : name(value));
const assetId: Field = (value) => (value === null || isId(value) ? value : INVALID);
const body: Field = (value) => (typeof value === "string" ? value.trim() : INVALID);
// Only the shape here; upsertCatalogItem checks the key exists in its folder.
const objectKey: Field = (value) => (value === null || (typeof value === "string" && isSafeObjectKey(value)) ? value : INVALID);
const KEY_FOLDERS = { flagKey: "paises_banderas", logoKey: "aerolineas" } as const;
const amount: Field = (value) => {
  if (value === null) return null;
  const text = typeof value === "number" && Number.isFinite(value) ? String(value) : value;
  return typeof text === "string" && /^\d{1,8}(\.\d{1,2})?$/.test(text) ? text : INVALID;
};

// Whitelist per kind: table, editable fields and those required on create (others default to null).
const KINDS = {
  country: { table: t.countries, fields: { name, iso2: code(/^[A-Za-z]{2}$/), flagKey: objectKey, cities }, required: ["name"] },
  airline: { table: t.airlines, fields: { name, iata: code(/^[A-Za-z0-9]{2,3}$/), color, logoKey: objectKey, logoBg: color }, required: ["name"] },
  hotelCategory: { table: t.hotelCategories, fields: { name }, required: ["name"] },
  zone: { table: t.zones, fields: { name }, required: ["name"] },
  category: { table: t.categories, fields: { name }, required: ["name"] },
  destination: { table: t.destinations, fields: { name }, required: ["name"] },
  origin: { table: t.origins, fields: { name }, required: ["name"] },
  cruiseLine: { table: t.cruiseLines, fields: { name }, required: ["name"] },
  tour: { table: t.tourCatalog, fields: { name, body, amount, city, mediaAssetId: assetId }, required: ["name", "body"] },
} as const satisfies Record<string, { table: unknown; fields: Record<string, Field>; required: readonly string[] }>;

export type CatalogKind = keyof typeof KINDS;
export type CatalogInput = Record<string, unknown>;

const COLUMNS = {
  country: { id: t.countries.id, name: t.countries.name, iso2: t.countries.iso2, flagKey: t.countries.flagKey, cities: t.countries.cities },
  airline: { id: t.airlines.id, name: t.airlines.name, iata: t.airlines.iata, color: t.airlines.color, logoKey: t.airlines.logoKey, logoBg: t.airlines.logoBg },
  hotelCategory: { id: t.hotelCategories.id, name: t.hotelCategories.name },
  zone: { id: t.zones.id, name: t.zones.name },
  category: { id: t.categories.id, name: t.categories.name },
  destination: { id: t.destinations.id, name: t.destinations.name },
  origin: { id: t.origins.id, name: t.origins.name },
  cruiseLine: { id: t.cruiseLines.id, name: t.cruiseLines.name },
  tour: { id: t.tourCatalog.id, name: t.tourCatalog.name, body: t.tourCatalog.body, amount: t.tourCatalog.amount, city: t.tourCatalog.city, mediaAssetId: t.tourCatalog.mediaAssetId },
} as const;

type BaseItem = { id: string; name: string };
type CatalogRow = {
  country: BaseItem & { iso2: string | null; flagKey: string | null; cities: string[] };
  airline: BaseItem & { iata: string | null; color: string | null; logoKey: string | null; logoBg: string | null };
  hotelCategory: BaseItem;
  zone: BaseItem;
  category: BaseItem;
  destination: BaseItem;
  origin: BaseItem;
  cruiseLine: BaseItem;
  tour: BaseItem & { body: string; amount: string | null; city: string | null; mediaAssetId: string | null };
};

/** R16: all entries of a catalog ordered by name ascending, returning only the columns exposed per kind. */
export async function listCatalogItems<K extends CatalogKind>(kind: K): Promise<CatalogRow[K][]> {
  const table = KINDS[kind].table as typeof t.zones;
  return (await getDb().select(COLUMNS[kind] as typeof COLUMNS.zone).from(table).orderBy(asc(table.name))) as unknown as CatalogRow[K][];
}

export const isCatalogKind = (value: unknown): value is CatalogKind => typeof value === "string" && Object.hasOwn(KINDS, value);

/** Known fields of `kind` only; on create the required ones must be present, on update at least one field. */
export function parseCatalogInput(kind: CatalogKind, raw: unknown, mode: "create" | "update"): CatalogInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { fields, required } = KINDS[kind];
  const input: CatalogInput = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!Object.hasOwn(fields, key)) return null;
    const parsed = (fields as Record<string, Field>)[key](value);
    if (parsed === INVALID) return null;
    input[key] = parsed;
  }
  if (mode === "create" ? required.some((key) => !(key in input)) : Object.keys(input).length === 0) return null;
  return input;
}

const isUniqueViolation = (error: unknown) => {
  const { code, cause } = error as { code?: unknown; cause?: { code?: unknown } };
  return code === "23505" || cause?.code === "23505";
};

/**
 * Creates when `id` is null, else sets the given fields. A repeated name (exact, case-sensitive) or code (stored upper-case),
 * or a flagKey/logoKey that is not an image of its folder, is validation; a missing id, conflict. Throws ForbiddenError
 * without taxonomies.write. The asset row is locked FOR SHARE so it cannot be deleted before the write commits.
 */
export async function upsertCatalogItem(kind: CatalogKind, id: string | null, input: CatalogInput) {
  const { userId: actor } = await assertCan("taxonomies.write");
  // The input is whitelisted per kind.
  const table = KINDS[kind].table as typeof t.zones;
  try {
    return await getDb().transaction(async (tx) => {
      for (const [field, folder] of Object.entries(KEY_FOLDERS)) {
        const key = input[field];
        if (typeof key !== "string") continue;
        const { mediaAssets: m } = t;
        const found = await tx.select({ id: m.id }).from(m).where(and(eq(m.objectKey, key), eq(m.folder, folder), eq(m.kind, "image"))).for("share");
        if (found.length === 0) return VALIDATION;
      }
      if (typeof input.mediaAssetId === "string") {
        const m = t.mediaAssets;
        const [image] = await tx.select({ id: m.id }).from(m)
          .where(and(eq(m.id, input.mediaAssetId), eq(m.kind, "image"))).for("share");
        if (!image) return VALIDATION;
      }
      const changes = { ...input };
      if (kind === "country" && (typeof input.name === "string" || Array.isArray(input.cities))) {
        const { countries } = t;
        const [current] = id === null ? [] : await tx.select({ name: countries.name, cities: countries.cities })
          .from(countries).where(eq(countries.id, id)).for("update");
        if (id !== null && !current) return CONFLICT;
        if (typeof input.name === "string") {
          if (input.name === current?.name.trim()) delete changes.name;
          else changes.name = formatTitle(input.name);
        }
        if (Array.isArray(input.cities)) {
          const shownCities = current?.cities.map((city) => city.trim()).filter(Boolean);
          if (JSON.stringify(input.cities) === JSON.stringify(shownCities)) delete changes.cities;
          else changes.cities = input.cities.map(formatTitle);
        }
      }
      const result = { id: table.id, name: table.name };
      const [updated] = id === null
        ? await tx.insert(table).values({ ...changes, createdBy: actor, updatedBy: actor } as typeof table.$inferInsert).returning(result)
        : await tx.update(table).set({ ...changes, updatedBy: actor }).where(eq(table.id, id)).returning(result);
      if (!updated) return CONFLICT;
      await recordCmsAudit(tx, { entity: "catalog", entityId: updated.id, actor, action: id === null ? "alta" : "cambio",
        record: updated.name, summary: { fields: Object.keys(changes) } });
      return { id: updated.id };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return VALIDATION;
    throw error;
  }
}
