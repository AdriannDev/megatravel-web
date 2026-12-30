-- Run in a single transaction when 0012 is the latest migration.
DROP TABLE "public"."program_downloads";--> statement-breakpoint
DROP TYPE "public"."program_download_mode";--> statement-breakpoint
DROP TYPE "public"."program_download_kind";--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797233047594;
