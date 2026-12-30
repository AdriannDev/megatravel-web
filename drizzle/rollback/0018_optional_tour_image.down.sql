-- Run in one transaction with catalog writes paused.
-- Dropping the column also removes its foreign key and index.
ALTER TABLE "public"."optional_tours" DROP COLUMN "media_asset_id";
--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797611769582;
