-- Save affected rows and R2 keys before an operational rollback. R2 objects are kept.
ALTER TABLE "program_downloads" DROP CONSTRAINT "program_downloads_mode";--> statement-breakpoint
DELETE FROM "program_downloads" WHERE "kind" = 'conditions' OR "mode" = 'auto';--> statement-breakpoint
ALTER TYPE "public"."program_download_kind" RENAME TO "program_download_kind_0014";--> statement-breakpoint
ALTER TYPE "public"."program_download_mode" RENAME TO "program_download_mode_0014";--> statement-breakpoint
CREATE TYPE "public"."program_download_kind" AS ENUM ('word', 'pdf', 'social');--> statement-breakpoint
CREATE TYPE "public"."program_download_mode" AS ENUM ('upload', 'link');--> statement-breakpoint
ALTER TABLE "program_downloads"
  ALTER COLUMN "kind" TYPE "public"."program_download_kind" USING "kind"::text::"public"."program_download_kind",
  ALTER COLUMN "mode" TYPE "public"."program_download_mode" USING "mode"::text::"public"."program_download_mode";--> statement-breakpoint
DROP TYPE "public"."program_download_kind_0014";--> statement-breakpoint
DROP TYPE "public"."program_download_mode_0014";--> statement-breakpoint
ALTER TABLE "program_downloads" ADD CONSTRAINT "program_downloads_mode" CHECK (
  ("mode" = 'link' AND "external_url" IS NOT NULL AND "object_key" IS NULL
    AND "file_name" IS NULL AND "mime_type" IS NULL AND "bytes" IS NULL)
  OR
  ("mode" = 'upload' AND "external_url" IS NULL AND "object_key" IS NOT NULL
    AND "file_name" IS NOT NULL AND "mime_type" IS NOT NULL AND "bytes" IS NOT NULL
    AND "bytes" BETWEEN 1 AND 20971520
    AND ("kind" = 'word' AND "mime_type" = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      OR "kind" = 'pdf' AND "mime_type" = 'application/pdf')));--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797276488233;
