CREATE TYPE "public"."booking_kind" AS ENUM('reserva', 'separacion');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('dni', 'pasaporte', 'carnet_extranjeria');--> statement-breakpoint
CREATE TABLE "passenger_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"passenger_id" uuid NOT NULL,
	"type" "document_type" NOT NULL,
	"number" varchar(35),
	"expires_on" date,
	"status" "passport_status" DEFAULT 'pendiente' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "passenger_documents_passenger_type_unique" UNIQUE("passenger_id","type"),
	CONSTRAINT "passenger_documents_passport_expiry" CHECK ("passenger_documents"."type" = 'pasaporte' OR "passenger_documents"."expires_on" IS NULL)
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "kind" "booking_kind" DEFAULT 'reserva' NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "held_seats" integer;--> statement-breakpoint
ALTER TABLE "passenger_documents" ADD CONSTRAINT "passenger_documents_passenger_id_passengers_id_fk" FOREIGN KEY ("passenger_id") REFERENCES "public"."passengers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passenger_documents" ADD CONSTRAINT "passenger_documents_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passenger_documents" ADD CONSTRAINT "passenger_documents_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_held_seats_by_kind" CHECK (("bookings"."kind" = 'separacion' AND "bookings"."held_seats" IS NOT NULL AND "bookings"."held_seats" > 0)
    OR ("bookings"."kind" = 'reserva' AND "bookings"."held_seats" IS NULL));
--> statement-breakpoint
INSERT INTO "passenger_documents" ("passenger_id", "type", "number", "expires_on", "status", "created_at", "updated_at", "created_by", "updated_by")
SELECT "id", 'pasaporte', "passport", "passport_expires", "passport_status", "created_at", "updated_at", "created_by", "updated_by"
FROM "passengers"
WHERE "passport" IS NOT NULL OR "passport_expires" IS NOT NULL;
