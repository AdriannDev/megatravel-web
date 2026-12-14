CREATE TYPE "public"."program_download_kind" AS ENUM('word', 'pdf', 'social');--> statement-breakpoint
CREATE TYPE "public"."program_download_mode" AS ENUM('upload', 'link');--> statement-breakpoint
CREATE TABLE "program_downloads" (
	"program_id" uuid NOT NULL,
	"kind" "program_download_kind" NOT NULL,
	"mode" "program_download_mode" NOT NULL,
	"object_key" text,
	"external_url" text,
	"file_name" text,
	"mime_type" text,
	"bytes" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "program_downloads_program_id_kind_pk" PRIMARY KEY("program_id","kind"),
	CONSTRAINT "program_downloads_mode" CHECK (
      ("program_downloads"."mode" = 'link' AND "program_downloads"."external_url" IS NOT NULL AND "program_downloads"."object_key" IS NULL
        AND "program_downloads"."file_name" IS NULL AND "program_downloads"."mime_type" IS NULL AND "program_downloads"."bytes" IS NULL)
      OR
      ("program_downloads"."mode" = 'upload' AND "program_downloads"."external_url" IS NULL AND "program_downloads"."object_key" IS NOT NULL
        AND "program_downloads"."file_name" IS NOT NULL AND "program_downloads"."mime_type" IS NOT NULL AND "program_downloads"."bytes" IS NOT NULL
        AND "program_downloads"."bytes" BETWEEN 1 AND 20971520
        AND ("program_downloads"."kind" = 'word' AND "program_downloads"."mime_type" = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          OR "program_downloads"."kind" = 'pdf' AND "program_downloads"."mime_type" = 'application/pdf')))
);
--> statement-breakpoint
ALTER TABLE "program_downloads" ADD CONSTRAINT "program_downloads_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_downloads" ADD CONSTRAINT "program_downloads_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_downloads" ADD CONSTRAINT "program_downloads_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;