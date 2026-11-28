import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

export const userRole = pgEnum("user_role", ["marketing", "producto", "administrador"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull(),
    failedAttempts: integer("failed_attempts").notNull().default(0),
    lockedUntil: timestamptz("locked_until"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check("users_email_lowercase", sql`${table.email} = lower(${table.email})`),
    // Full argon2id PHC string; salt ≥ 8 bytes and tag ≥ 4 bytes (unpadded base64), as node:crypto requires.
    check(
      "users_password_hash_phc",
      sql`${table.passwordHash} ~ '^[$]argon2id[$]v=19[$]m=[0-9]+,t=[0-9]+,p=[0-9]+[$][A-Za-z0-9+/]{11,}[$][A-Za-z0-9+/]{6,}$'`,
    ),
    check("users_failed_attempts_non_negative", sql`${table.failedAttempts} >= 0`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    // SHA-256 hex digest of the session token; the token itself is never stored.
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamptz("expires_at").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (table) => [
    check("sessions_id_sha256_hex", sql`${table.id} ~ '^[0-9a-f]{64}$'`),
    index("sessions_user_id_idx").on(table.userId),
  ],
);
