CREATE TABLE "advisors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"normalized_key" text NOT NULL,
	CONSTRAINT "advisors_normalized_key_unique" UNIQUE("normalized_key")
);
--> statement-breakpoint
CREATE TABLE "agencies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"normalized_key" text NOT NULL,
	CONSTRAINT "agencies_normalized_key_unique" UNIQUE("normalized_key")
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "advisor_id" uuid;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "agency_id" uuid;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_advisor_id_advisors_id_fk" FOREIGN KEY ("advisor_id") REFERENCES "public"."advisors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_advisor_id_idx" ON "bookings" USING btree ("advisor_id");--> statement-breakpoint
CREATE INDEX "bookings_agency_id_idx" ON "bookings" USING btree ("agency_id");
--> statement-breakpoint
CREATE FUNCTION booking_list_name(value text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
RETURN upper(btrim(regexp_replace(normalize(value, NFC),
  U&'[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+', ' ', 'g'))
  COLLATE pg_catalog.pg_unicode_fast);
--> statement-breakpoint
CREATE FUNCTION booking_list_key(value text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
RETURN regexp_replace(normalize(booking_list_name(value), NFD),
  U&'[\0300-\036F\1AB0-\1AFF\1DC0-\1DFF\20D0-\20FF\FE20-\FE2F]', '', 'g');
--> statement-breakpoint
INSERT INTO agencies (name, normalized_key)
SELECT DISTINCT ON (key) name, key
FROM (SELECT booking_list_name(agency) AS name, booking_list_key(agency) AS key FROM bookings) AS legacy
WHERE key <> ''
ORDER BY key, (name = key) DESC, name COLLATE "C";
--> statement-breakpoint
INSERT INTO advisors (name, normalized_key)
SELECT DISTINCT ON (key) name, key
FROM (SELECT booking_list_name(advisor) AS name, booking_list_key(advisor) AS key FROM bookings) AS legacy
WHERE key <> ''
ORDER BY key, (name = key) DESC, name COLLATE "C";
--> statement-breakpoint
UPDATE bookings SET agency_id = agencies.id FROM agencies
WHERE agencies.normalized_key = booking_list_key(bookings.agency);
--> statement-breakpoint
UPDATE bookings SET advisor_id = advisors.id FROM advisors
WHERE advisors.normalized_key = booking_list_key(bookings.advisor);
