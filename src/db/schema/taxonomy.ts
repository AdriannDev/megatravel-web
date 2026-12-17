import { sql } from "drizzle-orm";
import { char, check, date, index, integer, pgEnum, pgTable, primaryKey, text, uuid, varchar, type AnyPgColumn, type PgColumnBuilderBase, type PgTableExtraConfigValue } from "drizzle-orm/pg-core";
import { audit, programs } from "./catalog.ts";

const hexColor = (column: AnyPgColumn) => sql`${column} ~ '^#[0-9A-Fa-f]{6}$'`;

// Spec 002 §6: taxonomies are named lists picked in the program form; spec 009 §6 adds columns to some.
const taxonomy = <T extends Record<string, PgColumnBuilderBase> = Record<never, never>>(
  name: string,
  extra = {} as T,
  constraints?: (table: Record<keyof T, AnyPgColumn>) => PgTableExtraConfigValue[],
) =>
  pgTable(
    name,
    {
      id: uuid("id").primaryKey().defaultRandom(),
      name: text("name").notNull().unique(),
      ...extra,
      ...audit(),
    },
    (table) => constraints?.(table) ?? [],
  );

export const zones = taxonomy("zones");
export const destinations = taxonomy("destinations");
// Spec 009 §6: iso2 and flag_key stay null until specs 005/010 fill them; flags are own copies only (RF-67).
export const countries = taxonomy("countries", {
  iso2: char("iso2", { length: 2 }).unique(),
  flagKey: text("flag_key"),
  cities: text("cities").array().notNull().default(sql`'{}'::text[]`),
});
export const categories = taxonomy("categories");
// Spec 009 §6: logo_key is an own copy; without it the UI shows a badge with the IATA code on color (#RRGGBB like promotions).
export const airlines = taxonomy(
  "airlines",
  {
    iata: varchar("iata", { length: 3 }).unique(),
    color: text("color"),
    logoKey: text("logo_key"),
    logoBg: text("logo_bg"),
  },
  (table) => [check("airlines_color_hex", hexColor(table.color))],
);
export const hotelCategories = taxonomy("hotel_categories");
// Spec 009 §6: the editor suggests origin names; programs.origin keeps the text.
export const origins = taxonomy("origins");
export const cruiseLines = taxonomy("cruise_lines");

// Deleting a program drops its links; a taxonomy entry still linked to a program cannot be deleted.
const bridge = (name: string, column: string, target: () => AnyPgColumn) =>
  pgTable(
    name,
    {
      programId: uuid("program_id")
        .notNull()
        .references(() => programs.id, { onDelete: "cascade" }),
      targetId: uuid(column)
        .notNull()
        .references(target, { onDelete: "restrict" }),
      ...audit(),
    },
    (table) => [primaryKey({ columns: [table.programId, table.targetId] }), index(`${name}_${column}_idx`).on(table.targetId)],
  );

export const programCountries = bridge("program_countries", "country_id", () => countries.id);
export const programAirlines = bridge("program_airlines", "airline_id", () => airlines.id);

// Spec 024 R9: separate the corner style from the label design. Keep the legacy enum value for migrations.
export const promotionStyle = pgEnum("promotion_style", ["estandar", "flash_sale", "cinta", "triple_incentivo"]);
export const promotionDesign = pgEnum("promotion_design", [
  "generica", "fiestas_patrias", "semana_santa", "crucero_mega", "ano_nuevo", "san_valentin",
]);

// R14: shown only while today, in the agency time zone, is within starts_on..ends_on (isPromotionActive).
export const promotions = pgTable(
  "promotions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    label: text("label").notNull(),
    color: text("color").notNull(),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    style: promotionStyle("style").notNull().default("estandar"),
    design: promotionDesign("design").notNull().default("generica"),
    // ADR-005: optimistic concurrency (spec 013 R1).
    version: integer("version").notNull().default(1),
    ...audit(),
  },
  (table) => [
    check("promotions_color_hex", hexColor(table.color)),
    check("promotions_range_ordered", sql`${table.startsOn} <= ${table.endsOn}`),
  ],
);
