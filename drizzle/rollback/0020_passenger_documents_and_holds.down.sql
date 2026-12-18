DROP TABLE "public"."passenger_documents";
--> statement-breakpoint
ALTER TABLE "public"."bookings" DROP CONSTRAINT "bookings_held_seats_by_kind", DROP COLUMN "held_seats", DROP COLUMN "kind";
--> statement-breakpoint
DROP TYPE "public"."document_type";
--> statement-breakpoint
DROP TYPE "public"."booking_kind";
--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797615530364;
