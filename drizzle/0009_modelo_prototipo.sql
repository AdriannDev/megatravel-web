CREATE TABLE "program_card_promotions" (
	"program_id" uuid NOT NULL,
	"promotion_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "program_card_promotions_program_id_promotion_id_pk" PRIMARY KEY("program_id","promotion_id")
);
--> statement-breakpoint
CREATE TABLE "program_optional_tours" (
	"program_id" uuid NOT NULL,
	"tour_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "program_optional_tours_program_id_tour_id_pk" PRIMARY KEY("program_id","tour_id")
);
--> statement-breakpoint
CREATE TABLE "program_zones" (
	"program_id" uuid NOT NULL,
	"zone_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "program_zones_program_id_zone_id_pk" PRIMARY KEY("program_id","zone_id")
);
--> statement-breakpoint
CREATE TABLE "destinations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "destinations_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "programs" RENAME COLUMN "meganet_url" TO "booking_url";--> statement-breakpoint
ALTER TABLE "programs" RENAME COLUMN "cafe_url" TO "description_url";--> statement-breakpoint
ALTER TABLE "programs" DROP CONSTRAINT "programs_retirement_lead_days_non_negative";--> statement-breakpoint
ALTER TABLE "programs" DROP CONSTRAINT "programs_featured_priority_positive";--> statement-breakpoint
ALTER TABLE "programs" DROP CONSTRAINT "programs_zone_id_zones_id_fk";
--> statement-breakpoint
ALTER TABLE "banners" DROP CONSTRAINT "banners_media_required";--> statement-breakpoint
ALTER TYPE "public"."banner_slot" RENAME TO "banner_slot_0008";--> statement-breakpoint
CREATE TYPE "public"."banner_slot" AS ENUM('hero', 'rompetrafico', 'fin_catalogo', 'fin_catalogo_contador', 'popup');--> statement-breakpoint
ALTER TABLE "banners" ALTER COLUMN "slot" SET DATA TYPE "public"."banner_slot" USING (
	CASE
		WHEN "slot"::text = 'inicio_grilla' AND "position" = 1 THEN 'fin_catalogo'
		WHEN "slot"::text = 'inicio_grilla' THEN 'fin_catalogo_contador'
		ELSE "slot"::text
	END
)::"public"."banner_slot";--> statement-breakpoint
DROP TYPE "public"."banner_slot_0008";--> statement-breakpoint
UPDATE "banners" SET "countdown_enabled" = false, "countdown_ends_at" = NULL
WHERE "slot" <> 'fin_catalogo_contador' AND ("countdown_enabled" OR "countdown_ends_at" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_media_required" CHECK (
	("slot" <> 'popup' AND "media_asset_id" IS NOT NULL)
	OR ("slot" = 'popup' AND ("popup_format" <> 'solo_imagen' OR "media_asset_id" IS NOT NULL))
);--> statement-breakpoint
ALTER TABLE "promotions" ALTER COLUMN "starts_on" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "promotions" ALTER COLUMN "ends_on" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "departures" ADD COLUMN "retirement_lead_days" integer DEFAULT 30 NOT NULL;--> statement-breakpoint
ALTER TABLE "departures" ADD COLUMN "price_condition" text DEFAULT 'Por persona en habitación doble' NOT NULL;--> statement-breakpoint
ALTER TABLE "departures" ADD COLUMN "priority" integer;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "destination_id" uuid;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "reel_url" text;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "reel_caption" text;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "hotel_notes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "rate_notes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "supplement_notes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "use_global_conditions" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "legal_notice" text;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "related_subtitle" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "contact_label" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "default_conditions" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "default_hotel_notes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "default_rate_notes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "default_supplement_notes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "tour_catalog" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "tour_catalog" ADD COLUMN "media_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "airlines" ADD COLUMN "logo_bg" text;--> statement-breakpoint
ALTER TABLE "countries" ADD COLUMN "cities" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "name" text;--> statement-breakpoint
UPDATE "promotions" SET "name" = "label";--> statement-breakpoint
ALTER TABLE "promotions" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "alt" text;--> statement-breakpoint
UPDATE "banners" SET "alt" = "title";--> statement-breakpoint
ALTER TABLE "banners" ALTER COLUMN "alt" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "banners" ALTER COLUMN "title" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "program_card_promotions" ADD CONSTRAINT "program_card_promotions_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_card_promotions" ADD CONSTRAINT "program_card_promotions_promotion_id_promotions_id_fk" FOREIGN KEY ("promotion_id") REFERENCES "public"."promotions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_optional_tours" ADD CONSTRAINT "program_optional_tours_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_optional_tours" ADD CONSTRAINT "program_optional_tours_tour_id_tour_catalog_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tour_catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_zones" ADD CONSTRAINT "program_zones_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_zones" ADD CONSTRAINT "program_zones_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "program_card_promotions_promotion_id_idx" ON "program_card_promotions" USING btree ("promotion_id");--> statement-breakpoint
CREATE INDEX "program_optional_tours_tour_id_idx" ON "program_optional_tours" USING btree ("tour_id");--> statement-breakpoint
CREATE INDEX "program_zones_zone_id_idx" ON "program_zones" USING btree ("zone_id");--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_destination_id_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."destinations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tour_catalog" ADD CONSTRAINT "tour_catalog_media_asset_id_media_assets_id_fk" FOREIGN KEY ("media_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
INSERT INTO "program_zones" ("program_id", "zone_id", "position")
SELECT "id", "zone_id", 1 FROM "programs" WHERE "zone_id" IS NOT NULL;--> statement-breakpoint
-- Legacy program lead times had no upper bound.
UPDATE "departures" AS d SET "retirement_lead_days" = LEAST(p."retirement_lead_days", 365)
FROM "programs" AS p WHERE d."program_id" = p."id";--> statement-breakpoint
-- Keep the earliest assigned category when a program had several.
UPDATE "programs" AS p SET "category_id" = first_category."category_id"
FROM (
	SELECT DISTINCT ON ("program_id") "program_id", "category_id"
	FROM "program_categories" ORDER BY "program_id", "created_at", "category_id"
) AS first_category WHERE first_category."program_id" = p."id";--> statement-breakpoint
UPDATE "settings" SET "default_conditions" = ARRAY["notes_conditions_template"]
WHERE btrim("notes_conditions_template") <> '';--> statement-breakpoint
INSERT INTO "program_list_items" ("program_id", "kind", "position", "body")
SELECT p."id", 'condicion', coalesce((
	SELECT max(i."position") + 1 FROM "program_list_items" AS i
	WHERE i."program_id" = p."id" AND i."kind" = 'condicion'
), 0), p."notes_conditions"
FROM "programs" AS p WHERE btrim(p."notes_conditions") <> '';--> statement-breakpoint
UPDATE "programs" AS p SET "use_global_conditions" = false
WHERE EXISTS (
	SELECT 1 FROM "program_list_items" AS i WHERE i."program_id" = p."id" AND i."kind" = 'condicion'
);--> statement-breakpoint
DROP TABLE "program_categories";--> statement-breakpoint
ALTER TABLE "programs" DROP COLUMN "retirement_lead_days";--> statement-breakpoint
ALTER TABLE "programs" DROP COLUMN "zone_id";--> statement-breakpoint
ALTER TABLE "programs" DROP COLUMN "is_cruise";--> statement-breakpoint
ALTER TABLE "programs" DROP COLUMN "featured_label";--> statement-breakpoint
ALTER TABLE "programs" DROP COLUMN "notes_keep_in_mind";--> statement-breakpoint
ALTER TABLE "programs" DROP COLUMN "notes_conditions";--> statement-breakpoint
ALTER TABLE "programs" DROP COLUMN "featured_priority";--> statement-breakpoint
ALTER TABLE "settings" DROP COLUMN "notes_keep_in_mind_template";--> statement-breakpoint
ALTER TABLE "settings" DROP COLUMN "notes_conditions_template";--> statement-breakpoint
ALTER TABLE "departures" ADD CONSTRAINT "departures_retirement_lead_days_range" CHECK ("departures"."retirement_lead_days" BETWEEN 0 AND 365);--> statement-breakpoint
ALTER TABLE "departures" ADD CONSTRAINT "departures_priority_positive" CHECK ("departures"."priority" >= 1);--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_countdown_slot" CHECK ("banners"."slot" = 'fin_catalogo_contador' OR (NOT "banners"."countdown_enabled" AND "banners"."countdown_ends_at" IS NULL));
