CREATE TYPE "public"."cms_audit_action" AS ENUM('alta', 'cambio', 'baja', 'estado', 'clonacion', 'restauracion', 'sincronizacion', 'rol', 'desactivacion', 'reactivacion', 'restablecimiento', 'desbloqueo', 'contrasena', 'recuperacion');--> statement-breakpoint
CREATE TYPE "public"."cms_audit_entity" AS ENUM('user', 'settings', 'program', 'departure', 'catalog', 'promotion', 'banner', 'media', 'blog');--> statement-breakpoint
CREATE TABLE "cms_audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"timestamp" timestamp with time zone DEFAULT now() NOT NULL,
	"actor" text NOT NULL,
	"entity" "cms_audit_entity" NOT NULL,
	"entity_id" text NOT NULL,
	"action" "cms_audit_action" NOT NULL,
	"record" text,
	"summary" jsonb
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "display_name" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "last_login_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "must_change_password" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
CREATE INDEX "cms_audit_events_timestamp_id_idx" ON "cms_audit_events" USING btree ("timestamp" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE FUNCTION "public"."reject_cms_audit_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'cms_audit_events is append-only';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "cms_audit_events_append_only"
BEFORE UPDATE OR DELETE OR TRUNCATE ON "public"."cms_audit_events"
FOR EACH STATEMENT EXECUTE FUNCTION "public"."reject_cms_audit_mutation"();
