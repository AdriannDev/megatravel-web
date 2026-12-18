-- Reverts 0004 so a build from before 0004 (which omits mtpe_code on insert) can create programs again.
-- Keeps every existing mtpe_code. Run it manually, in one transaction, BEFORE rolling back the app
-- (docs/specs/002-modelo-contenido/spec.md §6 «Reversión de 0004»).
-- Blocks writes to programs until commit, so a concurrent insert is either seen by max() below or runs after the new default and trigger exist.
LOCK TABLE "programs" IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
-- CYCLE: after 2147483647 (the column's limit) it wraps to 1 instead of failing with 22003.
CREATE SEQUENCE "public"."mtpe_code_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 CYCLE CACHE 1;--> statement-breakpoint
SELECT setval('"public"."mtpe_code_seq"', GREATEST((SELECT max("mtpe_code") FROM "programs"), 10000));--> statement-breakpoint
-- Locks each mtpe_code being written until commit, so mtpe_code_next() skips in-flight explicit codes invisible under MVCC.
CREATE FUNCTION "public"."mtpe_code_lock"() RETURNS trigger LANGUAGE plpgsql VOLATILE AS $$
BEGIN
  IF NEW."mtpe_code" IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('public.programs.mtpe_code'), NEW."mtpe_code");
  END IF;
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "mtpe_code_lock_trigger" BEFORE INSERT OR UPDATE OF "mtpe_code" ON "public"."programs" FOR EACH ROW EXECUTE FUNCTION "public"."mtpe_code_lock"();--> statement-breakpoint
-- Skips committed codes and codes locked by uncommitted writes, so the old insert never hits 23505 (including after wrapping).
CREATE FUNCTION "public"."mtpe_code_next"() RETURNS integer LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  code integer;
  lock_ns CONSTANT integer := hashtext('public.programs.mtpe_code');
BEGIN
  LOOP
    code := nextval('"public"."mtpe_code_seq"');
    CONTINUE WHEN EXISTS (SELECT 1 FROM "public"."programs" WHERE "mtpe_code" = code);
    CONTINUE WHEN NOT pg_try_advisory_xact_lock(lock_ns, code);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM "public"."programs" WHERE "mtpe_code" = code);
  END LOOP;
  RETURN code;
END $$;--> statement-breakpoint
ALTER TABLE "programs" ALTER COLUMN "mtpe_code" SET DEFAULT "public"."mtpe_code_next"();--> statement-breakpoint
-- Forget 0004 so the next forward deploy applies it again.
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1796327136735;
