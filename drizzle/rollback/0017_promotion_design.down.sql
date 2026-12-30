-- Run in one transaction with catalog writes paused.
-- PostgreSQL cannot remove an individual enum value, so triple_incentivo remains unused.
-- Legacy cinta rows remain estandar.
UPDATE "public"."promotions" SET "style" = 'estandar' WHERE "style" = 'triple_incentivo';
--> statement-breakpoint
ALTER TABLE "public"."promotions" DROP COLUMN "design";
--> statement-breakpoint
DROP TYPE "public"."promotion_design";
--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797547239716;
