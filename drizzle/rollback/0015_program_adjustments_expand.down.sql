-- Run in one transaction with catalog writes paused and before new writes diverge.
WITH batch_events AS (
  SELECT entity_id, action, record, summary, "timestamp"
  FROM "public"."cms_audit_events"
  WHERE actor = 'migration-021' AND entity = 'program'
    AND summary->>'batch' = '0015_program_adjustments_expand'
), active_changes AS (
  SELECT c.*
  FROM batch_events c
  WHERE c.action = 'cambio' AND NOT EXISTS (
    SELECT 1 FROM batch_events r
    WHERE r.entity_id = c.entity_id AND r.action = 'restauracion' AND r."timestamp" >= c."timestamp"
  )
), removed_zones AS (
  DELETE FROM "public"."program_zones" pz USING active_changes c
  WHERE pz.program_id = c.entity_id::uuid AND pz.zone_id = (c.summary->>'addedZoneId')::uuid
), restored_programs AS (
  SELECT entity_id, max(record) AS record, array_agg(DISTINCT field) AS fields
  FROM active_changes CROSS JOIN LATERAL jsonb_array_elements_text(summary->'fields') AS fields(field)
  GROUP BY entity_id
)
INSERT INTO "public"."cms_audit_events" (actor, entity, entity_id, action, record, summary)
SELECT 'migration-021', 'program', entity_id, 'restauracion', record,
  jsonb_build_object('batch', '0015_program_adjustments_expand', 'fields', fields)
FROM restored_programs;
--> statement-breakpoint
ALTER TABLE "public"."programs" DROP CONSTRAINT "programs_flight_label_typed_valid";
--> statement-breakpoint
ALTER TABLE "public"."programs" DROP COLUMN "flight_label_typed", DROP COLUMN "destination";
--> statement-breakpoint
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1797362181657;
