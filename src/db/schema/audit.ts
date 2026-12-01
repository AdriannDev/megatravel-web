import { timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "../schema.ts";

// Spec 002 §6: every catalog table records who and when created and last updated it.
// Own module so catalog.ts and taxonomy.ts, which import each other, can both call it at load time.
export const audit = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
});
