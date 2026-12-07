import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import { afterAll, beforeAll, vi } from "vitest";
import { getDb } from "./client";

export function registerTestSchema() {
  const base = process.env.TEST_DATABASE_URL;
  if (!base) throw new Error("TEST_DATABASE_URL is required for database tests");

  const schemaName = `megatravel_test_schema_${randomBytes(8).toString("hex")}`;
  const schema = sql.identifier(schemaName);
  const admin = drizzle({ connection: base });
  let db: ReturnType<typeof getDb> | undefined;

  beforeAll(async () => {
    await admin.transaction(async (tx) => {
      await tx.execute(sql`create schema ${schema}`);
      await tx.execute(sql`set local search_path to ${schema}`);
      // Redirect the schema-qualified references in the checked-in DDL alongside unqualified names.
      for (const migration of readMigrationFiles({ migrationsFolder: "./drizzle" })) {
        for (const statement of migration.sql) {
          await tx.execute(sql.raw(statement.replaceAll('"public".', `"${schemaName}".`)));
        }
      }
    });

    const url = new URL(base);
    const options = url.searchParams.get("options");
    url.searchParams.set("options", [options, `-csearch_path=${schemaName}`].filter(Boolean).join(" "));
    vi.stubEnv("DATABASE_URL", url.href);
    db = getDb();
  });

  afterAll(async () => {
    try {
      await db?.$client.end();
    } finally {
      try {
        // DROP DATABASE forces a cluster-wide checkpoint. DROP SCHEMA only cleans up this fixture.
        await admin.execute(sql`drop schema if exists ${schema} cascade`);
      } finally {
        vi.unstubAllEnvs();
        await admin.$client.end();
      }
    }
  });
}
