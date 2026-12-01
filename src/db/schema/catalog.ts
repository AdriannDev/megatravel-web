import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "../schema.ts";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });
const money = (name: string) => numeric(name, { precision: 10, scale: 2 });

// Spec 002 §6: every catalog table records who and when created and last updated it.
const audit = () => ({
  createdAt: timestamptz("created_at").notNull().defaultNow(),
  updatedAt: timestamptz("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
});

// ADR-005: optimistic concurrency, starts at 1.
const version = () => integer("version").notNull().default(1);

export const contentState = pgEnum("content_state", ["borrador", "publicado", "retirado"]);
export const listItemKind = pgEnum("list_item_kind", ["incluye", "no_incluye", "requisito", "condicion"]);
export const quotaSource = pgEnum("quota_source", ["manual", "drive"]);
export const stateChangeSource = pgEnum("state_change_source", ["manual", "automatico"]);
export const stateChangeEntity = pgEnum("state_change_entity", ["program", "departure"]);

// Board P3: starts at 10001; gaps from failed inserts are accepted.
export const mtpeCodeSeq = pgSequence("mtpe_code_seq", { startWith: 10001 });

export const programs = pgTable(
  "programs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mtpeCode: integer("mtpe_code")
      .notNull()
      .unique()
      .default(sql`nextval('mtpe_code_seq')`),
    state: contentState("state").notNull().default("borrador"),
    title: text("title").notNull(),
    days: integer("days").notNull(),
    nights: integer("nights").notNull(),
    retirementLeadDays: integer("retirement_lead_days").notNull().default(0),
    // FK to zones is added by spec 002 T3 (migration 0002).
    zoneId: uuid("zone_id"),
    cities: text("cities").array().notNull().default(sql`'{}'::text[]`),
    isCruise: boolean("is_cruise").notNull().default(false),
    flightLabel: text("flight_label"),
    airRoute: text("air_route"),
    meganetUrl: text("meganet_url"),
    cafeUrl: text("cafe_url"),
    featuredLabel: text("featured_label"),
    origin: text("origin"),
    notesKeepInMind: text("notes_keep_in_mind").notNull().default(""),
    notesConditions: text("notes_conditions").notNull().default(""),
    embedUrl: text("embed_url"),
    version: version(),
    ...audit(),
  },
  (table) => [
    check("programs_days_positive", sql`${table.days} >= 1`),
    check("programs_nights_non_negative", sql`${table.nights} >= 0`),
    check("programs_retirement_lead_days_non_negative", sql`${table.retirementLeadDays} >= 0`),
    check("programs_version_positive", sql`${table.version} >= 1`),
  ],
);

const programId = () =>
  uuid("program_id")
    .notNull()
    .references(() => programs.id, { onDelete: "cascade" });

// Return date is derived (departure date + days - 1, spec 002 R17); it is never stored.
export const departures = pgTable(
  "departures",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: programId(),
    date: date("date").notNull(),
    // null = not reported (still available); 0 = hidden (RF-21).
    quota: integer("quota"),
    quotaVisible: boolean("quota_visible").notNull(),
    lastSeats: boolean("last_seats").notNull().default(false),
    lastSeatsThreshold: integer("last_seats_threshold"),
    priceDouble: money("price_double").notNull(),
    pricePrevious: money("price_previous"),
    state: contentState("state").notNull().default("borrador"),
    // FK to promotions is added by spec 002 T3 (migration 0002).
    promotionId: uuid("promotion_id"),
    quotaReviewedAt: timestamptz("quota_reviewed_at"),
    version: version(),
    ...audit(),
  },
  (table) => [
    check("departures_quota_non_negative", sql`${table.quota} >= 0`),
    check("departures_last_seats_threshold_positive", sql`${table.lastSeatsThreshold} >= 1`),
    check("departures_price_double_non_negative", sql`${table.priceDouble} >= 0`),
    check("departures_version_positive", sql`${table.version} >= 1`),
    index("departures_program_id_date_idx").on(table.programId, table.date),
  ],
);

// Free-text label, amount and position: room rates and supplements share the shape.
const pricedLines = (name: string) =>
  pgTable(
    name,
    {
      id: uuid("id").primaryKey().defaultRandom(),
      programId: programId(),
      label: text("label").notNull(),
      amount: money("amount").notNull(),
      position: integer("position").notNull(),
      ...audit(),
    },
    (table) => [index(`${name}_program_id_position_idx`).on(table.programId, table.position)],
  );

export const programRates = pricedLines("program_rates");
export const supplements = pricedLines("supplements");

export const itineraryDays = pgTable(
  "itinerary_days",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: programId(),
    day: integer("day").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    ...audit(),
  },
  (table) => [
    check("itinerary_days_day_positive", sql`${table.day} >= 1`),
    index("itinerary_days_program_id_day_idx").on(table.programId, table.day),
  ],
);

export const programListItems = pgTable(
  "program_list_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: programId(),
    kind: listItemKind("kind").notNull(),
    body: text("body").notNull(),
    position: integer("position").notNull(),
    ...audit(),
  },
  (table) => [index("program_list_items_program_id_kind_idx").on(table.programId, table.kind, table.position)],
);

export const programHotels = pgTable(
  "program_hotels",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: programId(),
    country: text("country").notNull(),
    city: text("city").notNull(),
    hotel: text("hotel").notNull(),
    hotelCategory: text("hotel_category").notNull(),
    position: integer("position").notNull(),
    ...audit(),
  },
  (table) => [index("program_hotels_program_id_position_idx").on(table.programId, table.position)],
);

export const optionalTours = pgTable(
  "optional_tours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: programId(),
    name: text("name").notNull(),
    body: text("body").notNull(),
    amount: money("amount"),
    position: integer("position").notNull(),
    ...audit(),
  },
  (table) => [index("optional_tours_program_id_position_idx").on(table.programId, table.position)],
);

export const quotaHistory = pgTable(
  "quota_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    departureId: uuid("departure_id")
      .notNull()
      .references(() => departures.id, { onDelete: "cascade" }),
    oldQuota: integer("old_quota"),
    newQuota: integer("new_quota"),
    changedAt: timestamptz("changed_at").notNull().defaultNow(),
    source: quotaSource("source").notNull(),
    // User id or process name.
    actor: text("actor").notNull(),
    ...audit(),
  },
  (table) => [index("quota_history_departure_id_changed_at_idx").on(table.departureId, table.changedAt)],
);

// Log read by the RF-48 panel; kept when the program or departure is deleted.
export const stateChanges = pgTable(
  "state_changes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entity: stateChangeEntity("entity").notNull(),
    entityId: uuid("entity_id").notNull(),
    fromState: contentState("from_state").notNull(),
    toState: contentState("to_state").notNull(),
    reason: text("reason"),
    source: stateChangeSource("source").notNull(),
    // User id or process name.
    actor: text("actor").notNull(),
    changedAt: timestamptz("changed_at").notNull().defaultNow(),
    ...audit(),
  },
  (table) => [
    // R6: a manual change always carries a non-blank reason.
    check(
      "state_changes_manual_reason",
      sql`${table.source} <> 'manual' OR length(btrim(${table.reason})) > 0`,
    ),
    index("state_changes_entity_idx").on(table.entity, table.entityId, table.changedAt),
    index("state_changes_changed_at_idx").on(table.changedAt),
  ],
);

// Single row (id = 1), seeded by migration 0001. Defaults from Board P2 and RF-63.
export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    timezone: text("timezone").notNull().default("America/Lima"),
    quotaValidityHours: integer("quota_validity_hours").notNull().default(48),
    notesKeepInMindTemplate: text("notes_keep_in_mind_template").notNull().default(""),
    notesConditionsTemplate: text("notes_conditions_template").notNull().default(""),
    whatsapp: text("whatsapp").notNull().default(""),
    legalNotice: text("legal_notice").notNull().default(""),
    ...audit(),
  },
  (table) => [
    check("settings_single_row", sql`${table.id} = 1`),
    check("settings_quota_validity_hours_positive", sql`${table.quotaValidityHours} >= 1`),
  ],
);
