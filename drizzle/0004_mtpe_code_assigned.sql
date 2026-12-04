ALTER TABLE "programs" ALTER COLUMN "mtpe_code" DROP DEFAULT;--> statement-breakpoint
DROP SEQUENCE "public"."mtpe_code_seq";--> statement-breakpoint
DROP FUNCTION IF EXISTS "public"."mtpe_code_next"();