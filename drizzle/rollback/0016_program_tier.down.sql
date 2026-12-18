-- Run in one transaction with catalog writes paused.
ALTER TABLE "public"."programs" DROP CONSTRAINT "programs_tier_valid";
--> statement-breakpoint
ALTER TABLE "public"."programs" DROP COLUMN "tier";
--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797542351084;
