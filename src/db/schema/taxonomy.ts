import { sql } from "drizzle-orm";
import { check, date, index, pgTable, primaryKey, text, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import { audit } from "./audit.ts";
import { programs } from "./catalog.ts";

// Spec 002 §6: taxonomies are named lists picked in the program form.
const taxonomy = (name: string) =>
  pgTable(name, {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    ...audit(),
  });

export const zones = taxonomy("zones");
export const countries = taxonomy("countries");
export const categories = taxonomy("categories");
export const airlines = taxonomy("airlines");
export const hotelCategories = taxonomy("hotel_categories");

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
export const programCategories = bridge("program_categories", "category_id", () => categories.id);
export const programAirlines = bridge("program_airlines", "airline_id", () => airlines.id);

// R14: shown only while today, in the agency time zone, is within starts_on..ends_on (isPromotionActive).
export const promotions = pgTable(
  "promotions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    label: text("label").notNull(),
    color: text("color").notNull(),
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on").notNull(),
    ...audit(),
  },
  (table) => [
    check("promotions_color_hex", sql`${table.color} ~ '^#[0-9A-Fa-f]{6}$'`),
    check("promotions_range_ordered", sql`${table.startsOn} <= ${table.endsOn}`),
  ],
);
