ALTER TABLE "programs" ADD COLUMN "tier" text;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_tier_valid" CHECK ("programs"."tier" IN ('estandar', 'confort', 'plus'));