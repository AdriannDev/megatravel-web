DO $$
BEGIN
  LOCK TABLE "public"."departure_operations" IN ACCESS EXCLUSIVE MODE;

  IF EXISTS (
    SELECT 1
    FROM "public"."departure_operations"
    WHERE "pt_qty" IS NOT NULL
      AND CASE WHEN "pt_qty" ~ '^(0|[1-9][0-9]{0,9})$'
        THEN "pt_qty"::bigint > 2147483647
        ELSE true
      END
  ) THEN
    RAISE EXCEPTION 'Cannot roll back pt_qty to integer without data loss.';
  END IF;

  ALTER TABLE "public"."departure_operations"
    ALTER COLUMN "pt_qty" SET DATA TYPE integer USING "pt_qty"::integer,
    ADD CONSTRAINT "departure_operations_pt_qty_non_negative" CHECK ("pt_qty" >= 0);

  DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797889077888;
END;
$$;
