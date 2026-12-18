import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, NodePgSession } from "drizzle-orm/node-postgres";
import { PgDialect } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, vi } from "vitest";
import { getDb } from "./client";

export function createTestSchema() {
  const base = process.env.TEST_DATABASE_URL;
  if (!base) throw new Error("TEST_DATABASE_URL is required for database tests");

  const schemaName = `megatravel_test_schema_${randomBytes(8).toString("hex")}`;
  const schema = sql.identifier(schemaName);
  const journalName = `${schemaName}_migrations`;
  const journal = sql.identifier(journalName);
  const connection = new URL(base);
  const options = connection.searchParams.get("options");
  connection.searchParams.set("options", [options, `-csearch_path=${schemaName}`].filter(Boolean).join(" "));
  connection.searchParams.set("application_name", schemaName);
  const url = connection.href;
  const db = drizzle(url);

  // Redirect qualified objects, the rollback's advisory locks and Drizzle's journal to this fixture.
  const rewriteSql = (statement: string) => statement
    .replaceAll('"public".', `"${schemaName}".`)
    .replaceAll("'public.programs.mtpe_code'", `'${schemaName}.programs.mtpe_code'`)
    .replaceAll('"drizzle"."__drizzle_migrations"', `"${journalName}"."__drizzle_migrations"`);

  const create = () => db.execute(sql`create schema ${schema}`);

  const migrate = async (migrationsFolder = "./drizzle") => {
    const config = { migrationsFolder, migrationsSchema: journalName };
    const migrations = readMigrationFiles(config).map((migration) => ({ ...migration, sql: migration.sql.map(rewriteSql) }));
    const dialect = new PgDialect();
    const session = new NodePgSession<Record<string, never>, Record<string, never>>(db.$client, dialect, undefined);
    await dialect.migrate(migrations, session, config);
  };

  const drop = async () => {
    try {
      await db.$client.end();
    } finally {
      const admin = drizzle(base);
      try {
        // DROP DATABASE forces a cluster-wide checkpoint. DROP SCHEMA only cleans up this fixture.
        await admin.execute(sql`drop schema if exists ${schema}, ${journal} cascade`);
      } finally {
        await admin.$client.end();
      }
    }
  };

  return { db, url, create, migrate, drop, rewriteSql };
}

export function registerTestSchema({ useAppDb = true } = {}) {
  const fixture = createTestSchema();
  let appDb: ReturnType<typeof getDb> | undefined;

  beforeAll(async () => {
    await fixture.create();
    await fixture.migrate();
    if (useAppDb) {
      vi.stubEnv("DATABASE_URL", fixture.url);
      appDb = getDb();
    }
  });

  afterAll(async () => {
    try {
      await appDb?.$client.end();
    } finally {
      if (useAppDb) vi.unstubAllEnvs();
      await fixture.drop();
    }
  });

  return fixture;
}
