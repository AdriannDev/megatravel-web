CREATE TYPE "public"."promotion_style" AS ENUM('estandar', 'flash_sale', 'cinta');--> statement-breakpoint
CREATE TYPE "public"."popup_format" AS ENUM('texto', 'solo_imagen', 'carrusel');--> statement-breakpoint
CREATE TYPE "public"."popup_frequency" AS ENUM('sesion', 'diaria');--> statement-breakpoint
CREATE TYPE "public"."popup_kind" AS ENUM('promocion', 'noticia');--> statement-breakpoint
CREATE TABLE "banner_slides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"banner_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"media_asset_id" uuid NOT NULL,
	"eyebrow" text,
	"title" text,
	"message" text,
	"link_url" text,
	"button_label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "banner_slides_position_range" CHECK ("banner_slides"."position" BETWEEN 1 AND 3)
);
--> statement-breakpoint
ALTER TABLE "banners" ALTER COLUMN "media_asset_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "new_badge_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "new_badge_label" text;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "new_badge_ends_on" date;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "featured_priority" integer;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "style" "promotion_style" DEFAULT 'estandar' NOT NULL;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "mobile_media_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "eyebrow" text;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "button_label" text;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "countdown_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Spec 013 R1: keep every countdown configured before this migration.
UPDATE "banners" SET "countdown_enabled" = true WHERE "countdown_ends_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "popup_format" "popup_format";--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "popup_kind" "popup_kind";--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "popup_frequency" "popup_frequency";--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "popup_delay_seconds" integer;--> statement-breakpoint
ALTER TABLE "banner_slides" ADD CONSTRAINT "banner_slides_banner_id_banners_id_fk" FOREIGN KEY ("banner_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "banner_slides" ADD CONSTRAINT "banner_slides_media_asset_id_media_assets_id_fk" FOREIGN KEY ("media_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "banner_slides" ADD CONSTRAINT "banner_slides_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "banner_slides" ADD CONSTRAINT "banner_slides_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "banner_slides_banner_id_position_idx" ON "banner_slides" USING btree ("banner_id","position");--> statement-breakpoint
CREATE INDEX "banner_slides_media_asset_id_idx" ON "banner_slides" USING btree ("media_asset_id");--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_mobile_media_asset_id_media_assets_id_fk" FOREIGN KEY ("mobile_media_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_featured_priority_positive" CHECK ("programs"."featured_priority" IS NULL OR "programs"."featured_priority" >= 1);--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_media_required" CHECK (("banners"."slot" <> 'popup' AND "banners"."media_asset_id" IS NOT NULL) OR ("banners"."slot" = 'popup' AND ("banners"."popup_format" <> 'solo_imagen' OR "banners"."media_asset_id" IS NOT NULL)));--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_popup_delay_range" CHECK ("banners"."popup_delay_seconds" IS NULL OR "banners"."popup_delay_seconds" BETWEEN 0 AND 60);