DROP TRIGGER IF EXISTS "mtpe_code_lock_trigger" ON "public"."programs";--> statement-breakpoint
ALTER TABLE "programs" ALTER COLUMN "mtpe_code" DROP DEFAULT;--> statement-breakpoint
DROP SEQUENCE "public"."mtpe_code_seq";--> statement-breakpoint
DROP FUNCTION IF EXISTS "public"."mtpe_code_next"();--> statement-breakpoint
DROP FUNCTION IF EXISTS "public"."mtpe_code_lock"();