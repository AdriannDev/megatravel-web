ALTER TABLE "departure_operations" DROP CONSTRAINT "departure_operations_pt_qty_non_negative";--> statement-breakpoint
ALTER TABLE "departure_operations" ALTER COLUMN "pt_qty" SET DATA TYPE varchar(80) USING "pt_qty"::text;
