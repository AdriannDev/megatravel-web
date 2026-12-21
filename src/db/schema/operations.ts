import { sql } from "drizzle-orm";
import { check, date, index, integer, jsonb, numeric, pgEnum, pgTable, primaryKey, text, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "../schema.ts";
import { audit, departures } from "./catalog.ts";

const departureId = () => uuid("departure_id").notNull().references(() => departures.id, { onDelete: "restrict" });

export const operationType = pgEnum("operation_type", ["bloqueo", "tarifa_publicada"]);
export const operationState = pgEnum("operation_state", ["abierta", "reduccion", "cerrada", "anulada"]);
export const quotaMovementKind = pgEnum("quota_movement_kind", ["ampliacion", "devuelto", "no_devuelto"]);
export const quotaMovementOrigin = pgEnum("quota_movement_origin", ["operaciones", "cms"]);
export const bookingStatus = pgEnum("booking_status", ["activa", "anulada"]);
export const bookingKind = pgEnum("booking_kind", ["reserva", "separacion"]);
export const passengerTitle = pgEnum("passenger_title", ["MR", "MRS", "CHD", "INF"]);
export const passportStatus = pgEnum("passport_status", ["pendiente", "ok", "vencido"]);
export const documentType = pgEnum("document_type", ["dni", "pasaporte", "carnet_extranjeria"]);
export const assistCardStatus = pgEnum("assist_card_status", ["pendiente", "emitida"]);
export const passengerStatus = pgEnum("passenger_status", ["activo", "anulado"]);
export const operationAuditEntity = pgEnum("operation_audit_entity", ["booking", "passenger", "movement", "deadline", "note", "attachment", "operation"]);
export const operationAuditAction = pgEnum("operation_audit_action", ["alta", "cambio", "anulacion", "cierre"]);

export const departureOperations = pgTable("departure_operations", {
  departureId: departureId().primaryKey(),
  type: operationType("type").notNull(),
  opState: operationState("op_state").notNull(),
  stateReason: varchar("state_reason", { length: 200 }),
  initialQuota: integer("initial_quota").notNull(),
  lastSeatsThreshold: integer("last_seats_threshold").notNull().default(3),
  internalPrice: numeric("internal_price", { precision: 10, scale: 2 }),
  airLeadDays: integer("air_lead_days"),
  ptLeadDays: integer("pt_lead_days"),
  pt: varchar("pt", { length: 80 }),
  ptQty: integer("pt_qty"),
  version: integer("version").notNull().default(1),
  ...audit(),
}, (table) => [
  check("departure_operations_state_reason_required", sql`${table.opState} NOT IN ('cerrada', 'anulada') OR coalesce(btrim(${table.stateReason}), '') <> ''`),
  check("departure_operations_initial_quota_range", sql`${table.initialQuota} BETWEEN 0 AND 9999`),
  check("departure_operations_last_seats_threshold_non_negative", sql`${table.lastSeatsThreshold} >= 0`),
  check("departure_operations_air_lead_days_non_negative", sql`${table.airLeadDays} >= 0`),
  check("departure_operations_pt_lead_days_non_negative", sql`${table.ptLeadDays} >= 0`),
  check("departure_operations_pt_qty_non_negative", sql`${table.ptQty} >= 0`),
]);

export const quotaMovements = pgTable("quota_movements", {
  id: uuid("id").primaryKey().defaultRandom(),
  departureId: departureId(),
  kind: quotaMovementKind("kind").notNull(),
  delta: integer("delta").notNull(),
  reason: varchar("reason", { length: 380 }).notNull(),
  origin: quotaMovementOrigin("origin").notNull(),
  ...audit(),
}, (table) => [
  check("quota_movements_delta_by_kind", sql`(${table.kind} = 'ampliacion' AND ${table.delta} > 0)
    OR (${table.kind} = 'devuelto' AND ${table.delta} < 0)
    OR (${table.kind} = 'no_devuelto' AND ${table.delta} = 0)`),
  check("quota_movements_reason_required", sql`btrim(${table.reason}) <> ''`),
]);

export const operationDeadlines = pgTable("operation_deadlines", {
  id: uuid("id").primaryKey().defaultRandom(),
  departureId: departureId(),
  label: varchar("label", { length: 80 }).notNull(),
  dueOn: date("due_on").notNull(),
  resolution: varchar("resolution", { length: 550 }),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closedBy: uuid("closed_by").references(() => users.id, { onDelete: "restrict" }),
  version: integer("version").notNull().default(1),
  ...audit(),
});

export const agencies = pgTable("agencies", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  normalizedKey: text("normalized_key").notNull().unique(),
});

export const advisors = pgTable("advisors", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  normalizedKey: text("normalized_key").notNull().unique(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  departureId: departureId(),
  advisor: varchar("advisor", { length: 80 }),
  agency: varchar("agency", { length: 80 }).notNull(),
  advisorId: uuid("advisor_id").references(() => advisors.id, { onDelete: "restrict" }),
  agencyId: uuid("agency_id").references(() => agencies.id, { onDelete: "restrict" }),
  agencyCity: varchar("agency_city", { length: 80 }),
  externalId: varchar("external_id", { length: 50 }),
  bookedOn: date("booked_on"),
  status: bookingStatus("status").notNull().default("activa"),
  kind: bookingKind("kind").notNull().default("reserva"),
  heldSeats: integer("held_seats"),
  reservationStatus: varchar("reservation_status", { length: 500 }),
  version: integer("version").notNull().default(1),
  cancelReason: text("cancel_reason"),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  cancelledBy: uuid("cancelled_by").references(() => users.id, { onDelete: "restrict" }),
  ...audit(),
}, (table) => [
  index("bookings_advisor_id_idx").on(table.advisorId),
  index("bookings_agency_id_idx").on(table.agencyId),
  check("bookings_agency_required", sql`btrim(${table.agency}) <> ''`),
  check("bookings_held_seats_by_kind", sql`(${table.kind} = 'separacion' AND ${table.heldSeats} IS NOT NULL AND ${table.heldSeats} > 0)
    OR (${table.kind} = 'reserva' AND ${table.heldSeats} IS NULL)`),
]);

export const passengers = pgTable("passengers", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "restrict" }),
  name: varchar("name", { length: 100 }).notNull(),
  title: passengerTitle("title"),
  birthDate: date("birth_date"),
  passport: varchar("passport", { length: 35 }),
  passportExpires: date("passport_expires"),
  passportStatus: passportStatus("passport_status").notNull().default("pendiente"),
  room: varchar("room", { length: 80 }),
  assistCard: assistCardStatus("assist_card").notNull().default("pendiente"),
  document: text("document"),
  observations: text("observations"),
  advisor: text("advisor"),
  status: passengerStatus("status").notNull().default("activo"),
  cancelReason: text("cancel_reason"),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  cancelledBy: uuid("cancelled_by").references(() => users.id, { onDelete: "restrict" }),
  version: integer("version").notNull().default(1),
  ...audit(),
}, (table) => [check("passengers_name_required", sql`btrim(${table.name}) <> ''`)]);

export const passengerDocuments = pgTable("passenger_documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  passengerId: uuid("passenger_id").notNull().references(() => passengers.id, { onDelete: "restrict" }),
  type: documentType("type").notNull(),
  number: varchar("number", { length: 35 }),
  expiresOn: date("expires_on"),
  status: passportStatus("status").notNull().default("pendiente"),
  version: integer("version").notNull().default(1),
  ...audit(),
}, (table) => [
  unique("passenger_documents_passenger_type_unique").on(table.passengerId, table.type),
  check("passenger_documents_passport_expiry", sql`${table.type} = 'pasaporte' OR ${table.expiresOn} IS NULL`),
]);

export const operationNotes = pgTable("operation_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  departureId: departureId(),
  body: varchar("body", { length: 1500 }).notNull(),
  ...audit(),
});

export const operationAttachments = pgTable("operation_attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  departureId: departureId(),
  storageKey: text("storage_key").notNull(),
  name: text("name").notNull(),
  mime: text("mime").notNull(),
  bytes: integer("bytes").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  ...audit(),
}, (table) => [check("operation_attachments_jpeg", sql`${table.mime} = 'image/jpeg'`)]);

export const operationAudit = pgTable("operation_audit", {
  id: uuid("id").primaryKey().defaultRandom(),
  entity: operationAuditEntity("entity").notNull(),
  entityId: uuid("entity_id").notNull(),
  action: operationAuditAction("action").notNull(),
  actor: text("actor").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  before: jsonb("before"),
  after: jsonb("after"),
  ...audit(),
});

export const alertReads = pgTable("alert_reads", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  alertKey: text("alert_key").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }).notNull().defaultNow(),
  ...audit(),
}, (table) => [primaryKey({ columns: [table.userId, table.alertKey] })]);
