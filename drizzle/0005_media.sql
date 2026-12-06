CREATE TYPE "public"."banner_slot" AS ENUM('hero', 'rompetrafico', 'inicio_grilla', 'popup');--> statement-breakpoint
CREATE TYPE "public"."media_folder" AS ENUM('programas', 'tours_opcionales', 'experiencias_pasajeros', 'aerolineas', 'paises_banderas', 'banners');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('image', 'video');--> statement-breakpoint
CREATE TYPE "public"."media_source" AS ENUM('r2', 'external');--> statement-breakpoint
CREATE TYPE "public"."program_media_slot" AS ENUM('hero', 'card', 'gallery', 'visual', 'itinerary', 'passenger');--> statement-breakpoint
CREATE TYPE "public"."sync_status" AS ENUM('ok', 'error');--> statement-breakpoint
CREATE TABLE "banners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slot" "banner_slot" NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"media_asset_id" uuid NOT NULL,
	"link_url" text,
	"countdown_ends_at" timestamp with time zone,
	"starts_on" date,
	"ends_on" date,
	"position" integer DEFAULT 1 NOT NULL,
	"state" "content_state" DEFAULT 'borrador' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "banners_range_ordered" CHECK ("banners"."starts_on" IS NULL OR "banners"."ends_on" IS NULL OR "banners"."starts_on" <= "banners"."ends_on"),
	CONSTRAINT "banners_position_positive" CHECK ("banners"."position" >= 1)
);
--> statement-breakpoint
CREATE TABLE "blog_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guid" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"article_url" text NOT NULL,
	"image_key" text,
	"published_at" timestamp with time zone,
	"position" integer NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "blog_posts_guid_unique" UNIQUE("guid"),
	CONSTRAINT "blog_posts_position_range" CHECK ("blog_posts"."position" BETWEEN 1 AND 6)
);
--> statement-breakpoint
CREATE TABLE "blog_sync_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "sync_status" NOT NULL,
	"source" "state_change_source" NOT NULL,
	"actor" text NOT NULL,
	"items_count" integer DEFAULT 0 NOT NULL,
	"error_code" text,
	"ran_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"folder" "media_folder" NOT NULL,
	"kind" "media_kind" NOT NULL,
	"source" "media_source" NOT NULL,
	"object_key" text,
	"external_url" text,
	"mime_type" text NOT NULL,
	"bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"sha256" text,
	"title" text NOT NULL,
	"alt" text DEFAULT '' NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "media_assets_object_key_unique" UNIQUE("object_key"),
	CONSTRAINT "media_assets_source_location" CHECK (("media_assets"."source" = 'r2' AND "media_assets"."object_key" IS NOT NULL AND "media_assets"."external_url" IS NULL) OR ("media_assets"."source" = 'external' AND "media_assets"."external_url" IS NOT NULL AND "media_assets"."object_key" IS NULL AND "media_assets"."kind" = 'video')),
	CONSTRAINT "media_assets_r2_image_metadata" CHECK ("media_assets"."source" = 'external' OR "media_assets"."kind" = 'video' OR ("media_assets"."width" IS NOT NULL AND "media_assets"."sha256" IS NOT NULL)),
	CONSTRAINT "media_assets_bytes_non_negative" CHECK ("media_assets"."bytes" >= 0),
	CONSTRAINT "media_assets_sha256_hex" CHECK ("media_assets"."sha256" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "program_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"media_asset_id" uuid NOT NULL,
	"slot" "program_media_slot" NOT NULL,
	"position" integer NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "program_media_position_non_negative" CHECK ("program_media"."position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_media_asset_id_media_assets_id_fk" FOREIGN KEY ("media_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "banners" ADD CONSTRAINT "banners_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_sync_runs" ADD CONSTRAINT "blog_sync_runs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_sync_runs" ADD CONSTRAINT "blog_sync_runs_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_media" ADD CONSTRAINT "program_media_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_media" ADD CONSTRAINT "program_media_media_asset_id_media_assets_id_fk" FOREIGN KEY ("media_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_media" ADD CONSTRAINT "program_media_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_media" ADD CONSTRAINT "program_media_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "banners_slot_state_position_idx" ON "banners" USING btree ("slot","state","position");--> statement-breakpoint
CREATE INDEX "media_assets_folder_created_at_idx" ON "media_assets" USING btree ("folder","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "program_media_single_slot_idx" ON "program_media" USING btree ("program_id","slot") WHERE "program_media"."slot" IN ('hero', 'card', 'visual');--> statement-breakpoint
CREATE INDEX "program_media_program_slot_position_idx" ON "program_media" USING btree ("program_id","slot","position");--> statement-breakpoint
CREATE INDEX "program_media_media_asset_id_idx" ON "program_media" USING btree ("media_asset_id");