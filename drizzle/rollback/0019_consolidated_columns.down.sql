ALTER TABLE "public"."users" DROP COLUMN "consolidated_columns";
--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797613819103;
