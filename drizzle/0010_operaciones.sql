CREATE TYPE "public"."assist_card_status" AS ENUM('pendiente', 'emitida');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('activa', 'anulada');--> statement-breakpoint
CREATE TYPE "public"."operation_audit_action" AS ENUM('alta', 'cambio', 'anulacion', 'cierre');--> statement-breakpoint
CREATE TYPE "public"."operation_audit_entity" AS ENUM('booking', 'passenger', 'movement', 'deadline', 'note', 'attachment', 'operation');--> statement-breakpoint
CREATE TYPE "public"."operation_state" AS ENUM('abierta', 'reduccion', 'cerrada', 'anulada');--> statement-breakpoint
CREATE TYPE "public"."operation_type" AS ENUM('bloqueo', 'tarifa_publicada');--> statement-breakpoint
CREATE TYPE "public"."passenger_status" AS ENUM('activo', 'anulado');--> statement-breakpoint
CREATE TYPE "public"."passenger_title" AS ENUM('MR', 'MRS', 'CHD', 'INF');--> statement-breakpoint
CREATE TYPE "public"."passport_status" AS ENUM('pendiente', 'ok', 'vencido');--> statement-breakpoint
CREATE TYPE "public"."quota_movement_kind" AS ENUM('ampliacion', 'devuelto', 'no_devuelto');--> statement-breakpoint
CREATE TYPE "public"."quota_movement_origin" AS ENUM('operaciones', 'cms');--> statement-breakpoint
ALTER TYPE "public"."quota_source" ADD VALUE 'operaciones';--> statement-breakpoint
ALTER TYPE "public"."state_change_source" ADD VALUE 'operaciones';--> statement-breakpoint
CREATE TABLE "alert_reads" (
	"user_id" uuid NOT NULL,
	"alert_key" text NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "alert_reads_user_id_alert_key_pk" PRIMARY KEY("user_id","alert_key")
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"departure_id" uuid NOT NULL,
	"advisor" varchar(80),
	"agency" varchar(80) NOT NULL,
	"agency_city" varchar(80),
	"external_id" varchar(50),
	"booked_on" date,
	"status" "booking_status" DEFAULT 'activa' NOT NULL,
	"reservation_status" varchar(500),
	"cancel_reason" text,
	"cancelled_at" timestamp with time zone,
	"cancelled_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "bookings_agency_required" CHECK (btrim("bookings"."agency") <> '')
);
--> statement-breakpoint
CREATE TABLE "departure_operations" (
	"departure_id" uuid PRIMARY KEY NOT NULL,
	"type" "operation_type" NOT NULL,
	"op_state" "operation_state" NOT NULL,
	"state_reason" varchar(200),
	"initial_quota" integer NOT NULL,
	"last_seats_threshold" integer DEFAULT 3 NOT NULL,
	"internal_price" numeric(10, 2),
	"air_lead_days" integer,
	"pt_lead_days" integer,
	"pt" varchar(80),
	"pt_qty" integer,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "departure_operations_state_reason_required" CHECK ("departure_operations"."op_state" NOT IN ('cerrada', 'anulada') OR coalesce(btrim("departure_operations"."state_reason"), '') <> ''),
	CONSTRAINT "departure_operations_initial_quota_range" CHECK ("departure_operations"."initial_quota" BETWEEN 0 AND 9999),
	CONSTRAINT "departure_operations_last_seats_threshold_non_negative" CHECK ("departure_operations"."last_seats_threshold" >= 0),
	CONSTRAINT "departure_operations_air_lead_days_non_negative" CHECK ("departure_operations"."air_lead_days" >= 0),
	CONSTRAINT "departure_operations_pt_lead_days_non_negative" CHECK ("departure_operations"."pt_lead_days" >= 0),
	CONSTRAINT "departure_operations_pt_qty_non_negative" CHECK ("departure_operations"."pt_qty" >= 0)
);
--> statement-breakpoint
CREATE TABLE "operation_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"departure_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"bytes" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "operation_attachments_jpeg" CHECK ("operation_attachments"."mime" = 'image/jpeg')
);
--> statement-breakpoint
CREATE TABLE "operation_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity" "operation_audit_entity" NOT NULL,
	"entity_id" uuid NOT NULL,
	"action" "operation_audit_action" NOT NULL,
	"actor" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "operation_deadlines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"departure_id" uuid NOT NULL,
	"label" varchar(80) NOT NULL,
	"due_on" date NOT NULL,
	"resolution" varchar(550),
	"closed_at" timestamp with time zone,
	"closed_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "operation_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"departure_id" uuid NOT NULL,
	"body" varchar(1500) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "passengers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"title" "passenger_title",
	"birth_date" date,
	"passport" varchar(35),
	"passport_expires" date,
	"passport_status" "passport_status" DEFAULT 'pendiente' NOT NULL,
	"room" varchar(80),
	"assist_card" "assist_card_status" DEFAULT 'pendiente' NOT NULL,
	"document" text,
	"observations" text,
	"advisor" text,
	"status" "passenger_status" DEFAULT 'activo' NOT NULL,
	"cancel_reason" text,
	"cancelled_at" timestamp with time zone,
	"cancelled_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "passengers_name_required" CHECK (btrim("passengers"."name") <> '')
);
--> statement-breakpoint
CREATE TABLE "quota_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"departure_id" uuid NOT NULL,
	"kind" "quota_movement_kind" NOT NULL,
	"delta" integer NOT NULL,
	"reason" varchar(380) NOT NULL,
	"origin" "quota_movement_origin" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "quota_movements_delta_by_kind" CHECK (("quota_movements"."kind" = 'ampliacion' AND "quota_movements"."delta" > 0)
    OR ("quota_movements"."kind" = 'devuelto' AND "quota_movements"."delta" < 0)
    OR ("quota_movements"."kind" = 'no_devuelto' AND "quota_movements"."delta" = 0)),
	CONSTRAINT "quota_movements_reason_required" CHECK (btrim("quota_movements"."reason") <> '')
);
--> statement-breakpoint
ALTER TABLE "alert_reads" ADD CONSTRAINT "alert_reads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alert_reads" ADD CONSTRAINT "alert_reads_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alert_reads" ADD CONSTRAINT "alert_reads_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_cancelled_by_users_id_fk" FOREIGN KEY ("cancelled_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "departure_operations" ADD CONSTRAINT "departure_operations_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "departure_operations" ADD CONSTRAINT "departure_operations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "departure_operations" ADD CONSTRAINT "departure_operations_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_attachments" ADD CONSTRAINT "operation_attachments_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_attachments" ADD CONSTRAINT "operation_attachments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_attachments" ADD CONSTRAINT "operation_attachments_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_audit" ADD CONSTRAINT "operation_audit_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_audit" ADD CONSTRAINT "operation_audit_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_deadlines" ADD CONSTRAINT "operation_deadlines_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_deadlines" ADD CONSTRAINT "operation_deadlines_closed_by_users_id_fk" FOREIGN KEY ("closed_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_deadlines" ADD CONSTRAINT "operation_deadlines_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_deadlines" ADD CONSTRAINT "operation_deadlines_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_notes" ADD CONSTRAINT "operation_notes_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_notes" ADD CONSTRAINT "operation_notes_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operation_notes" ADD CONSTRAINT "operation_notes_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passengers" ADD CONSTRAINT "passengers_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passengers" ADD CONSTRAINT "passengers_cancelled_by_users_id_fk" FOREIGN KEY ("cancelled_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passengers" ADD CONSTRAINT "passengers_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passengers" ADD CONSTRAINT "passengers_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quota_movements" ADD CONSTRAINT "quota_movements_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quota_movements" ADD CONSTRAINT "quota_movements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quota_movements" ADD CONSTRAINT "quota_movements_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
INSERT INTO "departure_operations" ("departure_id", "type", "op_state", "initial_quota", "last_seats_threshold")
SELECT "id", 'bloqueo', 'abierta', coalesce("quota", 0), coalesce("last_seats_threshold", 3)
FROM "departures";--> statement-breakpoint
UPDATE "departures" SET "quota" = 0 WHERE "quota" IS NULL;--> statement-breakpoint
ALTER TABLE "departures" ALTER COLUMN "quota" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "departures" ALTER COLUMN "quota" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "departures" DROP COLUMN "last_seats_threshold";--> statement-breakpoint
ALTER TABLE "departures" DROP COLUMN "quota_reviewed_at";--> statement-breakpoint
ALTER TABLE "settings" DROP COLUMN "quota_validity_hours";
