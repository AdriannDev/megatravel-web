-- Verify on a disposable database. Application rollback keeps this history.
DROP TABLE "public"."cms_audit_events";--> statement-breakpoint
DROP FUNCTION "public"."reject_cms_audit_mutation"();--> statement-breakpoint
DROP TYPE "public"."cms_audit_entity";--> statement-breakpoint
DROP TYPE "public"."cms_audit_action";--> statement-breakpoint
ALTER TABLE "public"."settings" DROP COLUMN "version";--> statement-breakpoint
ALTER TABLE "public"."users" DROP COLUMN "display_name", DROP COLUMN "last_login_at", DROP COLUMN "active", DROP COLUMN "must_change_password";--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797263294787;
