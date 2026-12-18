import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, numeric, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "../schema.ts";
import { mediaAssets } from "./media.ts";
import { categories, cruiseLines, destinations, promotions, zones } from "./taxonomy.ts";

const money = (name: string) => numeric(name, { precision: 10, scale: 2 });

// Spec 002 §6: every catalog table records who and when created and last updated it.
// Function declaration (hoisted): taxonomy.ts imports it in a cycle with this module and calls it at load time.
export function audit() {
  return {
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  };
}

const programId = () =>
  uuid("program_id")
    .notNull()
    .references(() => programs.id, { onDelete: "cascade" });

export const contentState = pgEnum("content_state", ["borrador", "publicado", "retirado"]);
export const listItemKind = pgEnum("list_item_kind", ["incluye", "no_incluye", "requisito", "condicion"]);
export const quotaSource = pgEnum("quota_source", ["manual", "drive", "operaciones"]);
export const stateChangeSource = pgEnum("state_change_source", ["manual", "automatico", "operaciones"]);
export const stateChangeEntity = pgEnum("state_change_entity", ["program", "departure"]);

export const programs = pgTable("programs", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Assigned by the company and required on create (Board decision, MEG-93); no sequence or default.
  mtpeCode: integer("mtpe_code").notNull().unique(),
  state: contentState("state").notNull().default("borrador"),
  title: text("title").notNull(),
  days: integer("days").notNull(),
  nights: integer("nights").notNull(),
  destinationId: uuid("destination_id").references(() => destinations.id, { onDelete: "restrict" }),
  destination: text("destination"),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "restrict" }),
  tier: text("tier", { enum: ["estandar", "confort", "plus"] }),
  cities: text("cities").array().notNull().default(sql`'{}'::text[]`),
  flightLabel: text("flight_label"),
  flightLabelTyped: text("flight_label_typed", { enum: ["Vuelo incluido", "Vuelo no incluido"] }),
  airRoute: text("air_route"),
  bookingUrl: text("booking_url"),
  descriptionUrl: text("description_url"),
  reelUrl: text("reel_url"),
  reelCaption: text("reel_caption"),
  origin: text("origin"),
  hotelNotes: text("hotel_notes").array().notNull().default(sql`'{}'::text[]`),
  rateNotes: text("rate_notes").array().notNull().default(sql`'{}'::text[]`),
  supplementNotes: text("supplement_notes").array().notNull().default(sql`'{}'::text[]`),
  useGlobalConditions: boolean("use_global_conditions").notNull().default(true),
  legalNotice: text("legal_notice"),
  relatedSubtitle: text("related_subtitle"),
  embedUrl: text("embed_url"),
  // Spec 009 §6 (migration 0003).
  cruiseLineId: uuid("cruise_line_id").references(() => cruiseLines.id, { onDelete: "restrict" }),
  // Spec 013 R1 (migration 0007): "Nuevo" badge, current while enabled and today <= new_badge_ends_on when set.
  newBadgeEnabled: boolean("new_badge_enabled").notNull().default(false),
  newBadgeLabel: text("new_badge_label"),
  newBadgeEndsOn: date("new_badge_ends_on"),
  // ADR-005: optimistic concurrency.
  version: integer("version").notNull().default(1),
  ...audit(),
}, (table) => [
  check("programs_flight_label_typed_valid", sql`${table.flightLabelTyped} IN ('Vuelo incluido', 'Vuelo no incluido')`),
  check("programs_tier_valid", sql`${table.tier} IN ('estandar', 'confort', 'plus')`),
]);

export const programZones = pgTable(
  "program_zones",
  {
    programId: programId(),
    zoneId: uuid("zone_id").notNull().references(() => zones.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.programId, table.zoneId] }),
    index("program_zones_zone_id_idx").on(table.zoneId),
  ],
);

export const programCardPromotions = pgTable(
  "program_card_promotions",
  {
    programId: programId(),
    promotionId: uuid("promotion_id").notNull().references(() => promotions.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.programId, table.promotionId] }),
    index("program_card_promotions_promotion_id_idx").on(table.promotionId),
  ],
);

// Return date is derived (departure date + days - 1, spec 002 R17); it is never stored.
export const departures = pgTable("departures", {
  id: uuid("id").primaryKey().defaultRandom(),
  programId: programId(),
  date: date("date").notNull(),
    retirementLeadDays: integer("retirement_lead_days").notNull().default(30),
    priceCondition: text("price_condition").notNull().default("Por persona en habitación doble"),
    // The highest priority wins in the featured sort.
    priority: integer("priority"),
  // Spec 016: available quota derived from Operations.
  quota: integer("quota").notNull().default(0),
  quotaVisible: boolean("quota_visible").notNull(),
  lastSeats: boolean("last_seats").notNull().default(false),
  priceDouble: money("price_double").notNull(),
  pricePrevious: money("price_previous"),
  state: contentState("state").notNull().default("borrador"),
  // FK added by migration 0002 (spec 002 T3).
  promotionId: uuid("promotion_id").references(() => promotions.id, { onDelete: "restrict" }),
  version: integer("version").notNull().default(1),
  ...audit(),
}, (table) => [
  check("departures_retirement_lead_days_range", sql`${table.retirementLeadDays} BETWEEN 0 AND 365`),
  check("departures_priority_positive", sql`${table.priority} >= 1`),
]);

// Room rates and supplements share the shape (free-text label, amount, position); jscpd rejects two copies.
const pricedLines = (name: string) =>
  pgTable(name, {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: programId(),
    label: text("label").notNull(),
    amount: money("amount").notNull(),
    position: integer("position").notNull(),
    ...audit(),
  });

export const programRates = pricedLines("program_rates");
export const supplements = pricedLines("supplements");

export const itineraryDays = pgTable("itinerary_days", {
  id: uuid("id").primaryKey().defaultRandom(),
  programId: programId(),
  day: integer("day").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  ...audit(),
});

export const programListItems = pgTable("program_list_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  programId: programId(),
  kind: listItemKind("kind").notNull(),
  body: text("body").notNull(),
  position: integer("position").notNull(),
  ...audit(),
});

export const programHotels = pgTable("program_hotels", {
  id: uuid("id").primaryKey().defaultRandom(),
  programId: programId(),
  country: text("country").notNull(),
  city: text("city").notNull(),
  hotel: text("hotel").notNull(),
  hotelCategory: text("hotel_category").notNull(),
  position: integer("position").notNull(),
  ...audit(),
});

export const optionalTours = pgTable(
  "optional_tours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: programId(),
    name: text("name").notNull(),
    body: text("body").notNull(),
    amount: money("amount"),
    position: integer("position").notNull(),
    mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, { onDelete: "restrict" }),
    ...audit(),
  },
  (table) => [index("optional_tours_media_asset_id_idx").on(table.mediaAssetId)],
);

// Spec 009 §6: tours offered in the editor; picking one copies it into optional_tours, so later edits
// here never change existing programs.
export const tourCatalog = pgTable("tour_catalog", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  body: text("body").notNull(),
  amount: money("amount"),
  city: text("city"),
  mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, { onDelete: "restrict" }),
  ...audit(),
});

export const programOptionalTours = pgTable(
  "program_optional_tours",
  {
    programId: programId(),
    tourId: uuid("tour_id").notNull().references(() => tourCatalog.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.programId, table.tourId] }),
    index("program_optional_tours_tour_id_idx").on(table.tourId),
  ],
);

// Spec 009 §6: hand-picked related programs; no rows means "automatic by zone".
export const programRelated = pgTable(
  "program_related",
  {
    programId: programId(),
    relatedId: uuid("related_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    ...audit(),
  },
  (table) => [
    primaryKey({ columns: [table.programId, table.relatedId] }),
    index("program_related_related_id_idx").on(table.relatedId),
    check("program_related_not_self", sql`${table.programId} <> ${table.relatedId}`),
  ],
);

export const quotaHistory = pgTable("quota_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  departureId: uuid("departure_id")
    .notNull()
    .references(() => departures.id, { onDelete: "cascade" }),
  oldQuota: integer("old_quota"),
  newQuota: integer("new_quota"),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  source: quotaSource("source").notNull(),
  // User id or process name.
  actor: text("actor").notNull(),
  ...audit(),
});

// Log read by the RF-48 panel; kept when the program or departure is deleted.
export const stateChanges = pgTable("state_changes", {
  id: uuid("id").primaryKey().defaultRandom(),
  entity: stateChangeEntity("entity").notNull(),
  entityId: uuid("entity_id").notNull(),
  fromState: contentState("from_state").notNull(),
  toState: contentState("to_state").notNull(),
  reason: text("reason"),
  source: stateChangeSource("source").notNull(),
  actor: text("actor").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  ...audit(),
});

// Single row (id = 1), seeded by migration 0001.
export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    timezone: text("timezone").notNull().default("America/Lima"),
    contactLabel: text("contact_label"),
    defaultConditions: text("default_conditions").array().notNull().default(sql`'{}'::text[]`),
    defaultHotelNotes: text("default_hotel_notes").array().notNull().default(sql`'{}'::text[]`),
    defaultRateNotes: text("default_rate_notes").array().notNull().default(sql`'{}'::text[]`),
    defaultSupplementNotes: text("default_supplement_notes").array().notNull().default(sql`'{}'::text[]`),
    whatsapp: text("whatsapp").notNull().default(""),
    legalNotice: text("legal_notice").notNull().default(""),
    generalTermsUrl: text("general_terms_url"),
    version: integer("version").notNull().default(1),
    ...audit(),
  },
  (table) => [check("settings_single_row", sql`${table.id} = 1`)],
);
