import { index, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const cmsAuditEntity = pgEnum("cms_audit_entity", [
  "user", "settings", "program", "departure", "catalog", "promotion", "banner", "media", "blog",
]);

export const cmsAuditAction = pgEnum("cms_audit_action", [
  "alta", "cambio", "baja", "estado", "clonacion", "restauracion", "sincronizacion",
  "rol", "desactivacion", "reactivacion", "restablecimiento", "desbloqueo", "contrasena", "recuperacion",
]);

export const cmsAuditEvents = pgTable("cms_audit_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
  actor: text("actor").notNull(),
  entity: cmsAuditEntity("entity").notNull(),
  entityId: text("entity_id").notNull(),
  action: cmsAuditAction("action").notNull(),
  record: text("record"),
  summary: jsonb("summary").$type<{ fields: string[] }>(),
}, (table) => [index("cms_audit_events_timestamp_id_idx").on(table.timestamp.desc(), table.id.desc())]);
