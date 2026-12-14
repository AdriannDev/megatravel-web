ALTER TABLE "program_downloads" DROP CONSTRAINT "program_downloads_mode";--> statement-breakpoint
ALTER TYPE "public"."program_download_kind" RENAME TO "program_download_kind_0012";--> statement-breakpoint
ALTER TYPE "public"."program_download_mode" RENAME TO "program_download_mode_0012";--> statement-breakpoint
CREATE TYPE "public"."program_download_kind" AS ENUM ('word', 'pdf', 'social', 'conditions');--> statement-breakpoint
CREATE TYPE "public"."program_download_mode" AS ENUM ('upload', 'link', 'auto');--> statement-breakpoint
ALTER TABLE "program_downloads"
  ALTER COLUMN "kind" TYPE "public"."program_download_kind" USING "kind"::text::"public"."program_download_kind",
  ALTER COLUMN "mode" TYPE "public"."program_download_mode" USING "mode"::text::"public"."program_download_mode";--> statement-breakpoint
DROP TYPE "public"."program_download_kind_0012";--> statement-breakpoint
DROP TYPE "public"."program_download_mode_0012";--> statement-breakpoint
ALTER TABLE "program_downloads" ADD CONSTRAINT "program_downloads_mode" CHECK (
      ("program_downloads"."mode" = 'link' AND "program_downloads"."external_url" IS NOT NULL AND "program_downloads"."object_key" IS NULL
        AND "program_downloads"."file_name" IS NULL AND "program_downloads"."mime_type" IS NULL AND "program_downloads"."bytes" IS NULL)
      OR
      ("program_downloads"."mode" = 'auto' AND "program_downloads"."kind" <> 'social' AND "program_downloads"."external_url" IS NULL AND "program_downloads"."object_key" IS NULL
        AND "program_downloads"."file_name" IS NULL AND "program_downloads"."mime_type" IS NULL AND "program_downloads"."bytes" IS NULL)
      OR
      ("program_downloads"."mode" = 'upload' AND "program_downloads"."external_url" IS NULL AND "program_downloads"."object_key" IS NOT NULL
        AND "program_downloads"."file_name" IS NOT NULL AND "program_downloads"."mime_type" IS NOT NULL AND "program_downloads"."bytes" IS NOT NULL
        AND "program_downloads"."bytes" BETWEEN 1 AND 20971520
        AND ("program_downloads"."kind" = 'word' AND "program_downloads"."mime_type" = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          OR "program_downloads"."kind" IN ('pdf', 'conditions') AND "program_downloads"."mime_type" = 'application/pdf')));
