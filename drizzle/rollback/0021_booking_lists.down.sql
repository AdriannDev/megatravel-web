ALTER TABLE "public"."bookings" DROP COLUMN "agency_id", DROP COLUMN "advisor_id";
--> statement-breakpoint
DROP TABLE "public"."agencies", "public"."advisors";
--> statement-breakpoint
DROP FUNCTION "public"."booking_list_key"(text);
--> statement-breakpoint
DROP FUNCTION "public"."booking_list_name"(text);
--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797871828260;
