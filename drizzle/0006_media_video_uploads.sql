CREATE TABLE "media_video_uploads" (
	"object_key" text PRIMARY KEY NOT NULL,
	"folder" "media_folder" NOT NULL,
	"mime_type" text NOT NULL,
	"bytes" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_video_uploads_mime_type" CHECK ("media_video_uploads"."mime_type" IN ('video/mp4', 'video/webm')),
	CONSTRAINT "media_video_uploads_bytes_range" CHECK ("media_video_uploads"."bytes" BETWEEN 1 AND 104857600)
);
--> statement-breakpoint
ALTER TABLE "media_video_uploads" ADD CONSTRAINT "media_video_uploads_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "media_video_uploads_expires_at_idx" ON "media_video_uploads" USING btree ("expires_at");