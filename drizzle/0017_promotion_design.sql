CREATE TYPE "public"."promotion_design" AS ENUM('generica', 'fiestas_patrias', 'semana_santa', 'crucero_mega', 'ano_nuevo', 'san_valentin');
--> statement-breakpoint
ALTER TYPE "public"."promotion_style" ADD VALUE IF NOT EXISTS 'triple_incentivo';
--> statement-breakpoint
ALTER TABLE "public"."promotions" ADD COLUMN "design" "public"."promotion_design" DEFAULT 'generica' NOT NULL;
--> statement-breakpoint
-- Normalize the retired style while keeping the existing optimistic version.
UPDATE "public"."promotions" SET "style" = 'estandar' WHERE "style" = 'cinta';
