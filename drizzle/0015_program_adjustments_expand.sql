ALTER TABLE "programs" ADD COLUMN "destination" text;--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "flight_label_typed" text;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_flight_label_typed_valid" CHECK ("programs"."flight_label_typed" IN ('Vuelo incluido', 'Vuelo no incluido'));--> statement-breakpoint
-- Run with catalog writes paused, before the application switches to the new columns.
WITH latest_batch_event AS (
  SELECT DISTINCT ON (entity_id) entity_id, action
  FROM "public"."cms_audit_events"
  WHERE actor = 'migration-021' AND entity = 'program'
    AND summary->>'batch' = '0015_program_adjustments_expand'
  ORDER BY entity_id, "timestamp" DESC, id DESC
), legacy AS (
  SELECT p.id, p.category_id, d.name AS destination,
    NULLIF(btrim(regexp_replace(
      lower(regexp_replace(normalize(p.flight_label, NFD),
        U&'[\0300-\036f\1ab0-\1aff\1dc0-\1dff\20d0-\20ff\fe20-\fe2f]', '', 'g') COLLATE "C"),
      U&'[[:space:]\0085\00a0\1680\2000-\200a\2028\2029\202f\205f\3000]+', ' ', 'g'
    )), '') AS flight_key,
    e.action IS DISTINCT FROM 'cambio' AS first_pass
  FROM "public"."programs" p
  LEFT JOIN "public"."destinations" d ON d.id = p.destination_id
  LEFT JOIN latest_batch_event e ON e.entity_id = p.id::text
), mapped AS (
  SELECT legacy.*,
    CASE flight_key
      WHEN 'vuelo incluido' THEN 'Vuelo incluido'
      WHEN 'incluye vuelo' THEN 'Vuelo incluido'
      WHEN 'vuelo no incluido' THEN 'Vuelo no incluido'
      WHEN 'no incluye vuelo' THEN 'Vuelo no incluido'
    END AS flight_label_typed
  FROM legacy
), unique_zones AS (
  SELECT name, (array_agg(id))[1] AS id
  FROM "public"."zones"
  GROUP BY name
  HAVING count(*) = 1
), added_zones AS (
  INSERT INTO "public"."program_zones" (program_id, zone_id, position)
  SELECT m.id, z.id, 1
  FROM mapped m
  JOIN unique_zones z ON z.name = m.destination
  WHERE NOT EXISTS (SELECT 1 FROM "public"."program_zones" pz WHERE pz.program_id = m.id)
  ON CONFLICT (program_id, zone_id) DO NOTHING
  RETURNING program_id, zone_id
), changes AS (
  SELECT m.id, m.destination, m.flight_label_typed, z.zone_id,
    array_remove(ARRAY[
      CASE WHEN p.destination IS DISTINCT FROM m.destination THEN 'destinationId' END,
      CASE WHEN p.flight_label_typed IS DISTINCT FROM m.flight_label_typed
        OR (m.first_pass AND m.flight_key IS NOT NULL) THEN 'flightLabel' END,
      CASE WHEN m.first_pass AND m.category_id IS NOT NULL THEN 'categoryId' END,
      CASE WHEN z.zone_id IS NOT NULL THEN 'zones' END
    ], NULL) AS fields
  FROM mapped m
  JOIN "public"."programs" p ON p.id = m.id
  LEFT JOIN added_zones z ON z.program_id = m.id
), changed_programs AS (
  UPDATE "public"."programs" p
  SET destination = c.destination, flight_label_typed = c.flight_label_typed, version = p.version + 1
  FROM changes c
  WHERE p.id = c.id AND cardinality(c.fields) > 0
  RETURNING p.id, p.mtpe_code, c.fields, c.zone_id
)
INSERT INTO "public"."cms_audit_events" (actor, entity, entity_id, action, record, summary)
SELECT 'migration-021', 'program', id::text, 'cambio', 'MTPE-' || mtpe_code,
  jsonb_strip_nulls(jsonb_build_object(
    'batch', '0015_program_adjustments_expand', 'fields', fields, 'addedZoneId', zone_id
  ))
FROM changed_programs;
