-- Reverts 0004 so a build from before 0004 (which omits mtpe_code on insert) can create programs again.
-- Keeps every existing mtpe_code: the restored sequence continues after the highest one.
-- Run it manually, in one transaction, BEFORE rolling back the app (docs/specs/002-modelo-contenido/spec.md §6 «Reversión de 0004»).
CREATE SEQUENCE "public"."mtpe_code_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 10001 CACHE 1;--> statement-breakpoint
SELECT setval('"public"."mtpe_code_seq"', GREATEST((SELECT max("mtpe_code") FROM "programs"), 10000));--> statement-breakpoint
ALTER TABLE "programs" ALTER COLUMN "mtpe_code" SET DEFAULT nextval('mtpe_code_seq');--> statement-breakpoint
-- Forget 0004 so the next forward deploy applies it again.
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1796327136735;
