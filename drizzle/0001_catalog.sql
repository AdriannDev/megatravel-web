CREATE TYPE "public"."content_state" AS ENUM('borrador', 'publicado', 'retirado');--> statement-breakpoint
CREATE TYPE "public"."list_item_kind" AS ENUM('incluye', 'no_incluye', 'requisito', 'condicion');--> statement-breakpoint
CREATE TYPE "public"."quota_source" AS ENUM('manual', 'drive');--> statement-breakpoint
CREATE TYPE "public"."state_change_entity" AS ENUM('program', 'departure');--> statement-breakpoint
CREATE TYPE "public"."state_change_source" AS ENUM('manual', 'automatico');--> statement-breakpoint
CREATE SEQUENCE "public"."mtpe_code_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 10001 CACHE 1;--> statement-breakpoint
CREATE TABLE "departures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"date" date NOT NULL,
	"quota" integer,
	"quota_visible" boolean NOT NULL,
	"last_seats" boolean DEFAULT false NOT NULL,
	"last_seats_threshold" integer,
	"price_double" numeric(10, 2) NOT NULL,
	"price_previous" numeric(10, 2),
	"state" "content_state" DEFAULT 'borrador' NOT NULL,
	"promotion_id" uuid,
	"quota_reviewed_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "departures_quota_non_negative" CHECK ("departures"."quota" >= 0),
	CONSTRAINT "departures_last_seats_threshold_positive" CHECK ("departures"."last_seats_threshold" >= 1),
	CONSTRAINT "departures_price_double_non_negative" CHECK ("departures"."price_double" >= 0),
	CONSTRAINT "departures_version_positive" CHECK ("departures"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "itinerary_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"day" integer NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "itinerary_days_day_positive" CHECK ("itinerary_days"."day" >= 1)
);
--> statement-breakpoint
CREATE TABLE "optional_tours" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"name" text NOT NULL,
	"body" text NOT NULL,
	"amount" numeric(10, 2),
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "program_hotels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"country" text NOT NULL,
	"city" text NOT NULL,
	"hotel" text NOT NULL,
	"hotel_category" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "program_list_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"kind" "list_item_kind" NOT NULL,
	"body" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "program_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"label" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mtpe_code" integer DEFAULT nextval('mtpe_code_seq') NOT NULL,
	"state" "content_state" DEFAULT 'borrador' NOT NULL,
	"title" text NOT NULL,
	"days" integer NOT NULL,
	"nights" integer NOT NULL,
	"retirement_lead_days" integer DEFAULT 0 NOT NULL,
	"zone_id" uuid,
	"cities" text[] DEFAULT '{}'::text[] NOT NULL,
	"is_cruise" boolean DEFAULT false NOT NULL,
	"flight_label" text,
	"air_route" text,
	"meganet_url" text,
	"cafe_url" text,
	"featured_label" text,
	"origin" text,
	"notes_keep_in_mind" text DEFAULT '' NOT NULL,
	"notes_conditions" text DEFAULT '' NOT NULL,
	"embed_url" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "programs_mtpe_code_unique" UNIQUE("mtpe_code"),
	CONSTRAINT "programs_days_positive" CHECK ("programs"."days" >= 1),
	CONSTRAINT "programs_nights_non_negative" CHECK ("programs"."nights" >= 0),
	CONSTRAINT "programs_retirement_lead_days_non_negative" CHECK ("programs"."retirement_lead_days" >= 0),
	CONSTRAINT "programs_version_positive" CHECK ("programs"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "quota_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"departure_id" uuid NOT NULL,
	"old_quota" integer,
	"new_quota" integer,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source" "quota_source" NOT NULL,
	"actor" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"timezone" text DEFAULT 'America/Lima' NOT NULL,
	"quota_validity_hours" integer DEFAULT 48 NOT NULL,
	"notes_keep_in_mind_template" text DEFAULT '' NOT NULL,
	"notes_conditions_template" text DEFAULT '' NOT NULL,
	"whatsapp" text DEFAULT '' NOT NULL,
	"legal_notice" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "settings_single_row" CHECK ("settings"."id" = 1),
	CONSTRAINT "settings_quota_validity_hours_positive" CHECK ("settings"."quota_validity_hours" >= 1)
);
--> statement-breakpoint
CREATE TABLE "state_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity" "state_change_entity" NOT NULL,
	"entity_id" uuid NOT NULL,
	"from_state" "content_state" NOT NULL,
	"to_state" "content_state" NOT NULL,
	"reason" text,
	"source" "state_change_source" NOT NULL,
	"actor" text NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "state_changes_manual_reason" CHECK ("state_changes"."source" <> 'manual' OR length(btrim("state_changes"."reason")) > 0)
);
--> statement-breakpoint
CREATE TABLE "supplements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"label" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
ALTER TABLE "departures" ADD CONSTRAINT "departures_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "departures" ADD CONSTRAINT "departures_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "departures" ADD CONSTRAINT "departures_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_days" ADD CONSTRAINT "itinerary_days_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_days" ADD CONSTRAINT "itinerary_days_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_days" ADD CONSTRAINT "itinerary_days_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "optional_tours" ADD CONSTRAINT "optional_tours_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "optional_tours" ADD CONSTRAINT "optional_tours_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "optional_tours" ADD CONSTRAINT "optional_tours_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_hotels" ADD CONSTRAINT "program_hotels_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_hotels" ADD CONSTRAINT "program_hotels_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_hotels" ADD CONSTRAINT "program_hotels_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_list_items" ADD CONSTRAINT "program_list_items_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_list_items" ADD CONSTRAINT "program_list_items_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_list_items" ADD CONSTRAINT "program_list_items_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_rates" ADD CONSTRAINT "program_rates_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_rates" ADD CONSTRAINT "program_rates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_rates" ADD CONSTRAINT "program_rates_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quota_history" ADD CONSTRAINT "quota_history_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quota_history" ADD CONSTRAINT "quota_history_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quota_history" ADD CONSTRAINT "quota_history_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "state_changes" ADD CONSTRAINT "state_changes_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "state_changes" ADD CONSTRAINT "state_changes_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplements" ADD CONSTRAINT "supplements_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplements" ADD CONSTRAINT "supplements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplements" ADD CONSTRAINT "supplements_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "departures_program_id_date_idx" ON "departures" USING btree ("program_id","date");--> statement-breakpoint
CREATE INDEX "itinerary_days_program_id_day_idx" ON "itinerary_days" USING btree ("program_id","day");--> statement-breakpoint
CREATE INDEX "optional_tours_program_id_position_idx" ON "optional_tours" USING btree ("program_id","position");--> statement-breakpoint
CREATE INDEX "program_hotels_program_id_position_idx" ON "program_hotels" USING btree ("program_id","position");--> statement-breakpoint
CREATE INDEX "program_list_items_program_id_kind_idx" ON "program_list_items" USING btree ("program_id","kind","position");--> statement-breakpoint
CREATE INDEX "program_rates_program_id_position_idx" ON "program_rates" USING btree ("program_id","position");--> statement-breakpoint
CREATE INDEX "quota_history_departure_id_changed_at_idx" ON "quota_history" USING btree ("departure_id","changed_at");--> statement-breakpoint
CREATE INDEX "state_changes_entity_idx" ON "state_changes" USING btree ("entity","entity_id","changed_at");--> statement-breakpoint
CREATE INDEX "state_changes_changed_at_idx" ON "state_changes" USING btree ("changed_at");--> statement-breakpoint
CREATE INDEX "supplements_program_id_position_idx" ON "supplements" USING btree ("program_id","position");--> statement-breakpoint
INSERT INTO "settings" ("id") VALUES (1) ON CONFLICT ("id") DO NOTHING;