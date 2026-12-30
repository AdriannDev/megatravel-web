import { sql } from "drizzle-orm";
import {
  boolean,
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

export const userRole = pgEnum("user_role", ["marketing", "producto", "administrador", "ventas", "reservas"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull(),
    displayName: text("display_name"),
    consolidatedColumns: text("consolidated_columns").array().notNull().default(sql`'{}'::text[]`),
    lastLoginAt: timestamptz("last_login_at"),
    active: boolean("active").notNull().default(true),
    mustChangePassword: boolean("must_change_password").notNull().default(false),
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
    // Exact hashPassword output: ADR-003 parameters, canonical unpadded base64 of a 16-byte salt and 32-byte tag.
    check(
      "users_password_hash_phc",
      sql`${table.passwordHash} ~ '^[$]argon2id[$]v=19[$]m=19456,t=2,p=1[$][A-Za-z0-9+/]{21}[AQgw][$][A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]$'`,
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

export * from "./schema/catalog.ts";
export * from "./schema/taxonomy.ts";
export * from "./schema/media.ts";
export * from "./schema/operations.ts";
export * from "./schema/administration.ts";
