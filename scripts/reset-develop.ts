// One-off develop reset. Dry run: npm run reset:develop
// Apply: provide the printed RESET_DIGEST and pass --apply. Retry storage with --objects-only.
import { DeleteObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import { drizzle } from "drizzle-orm/node-postgres";

if (import.meta.main) {
  // Node's type stripper needs extensions on the media module's relative imports.
  registerHooks({
    resolve(specifier, context, nextResolve) {
      try {
        return nextResolve(specifier, context);
      } catch (error) {
        if (!/^\.\.?\/[^.]*$/.test(specifier)) throw error;
        return nextResolve(`${specifier}.ts`, context);
      }
    },
  });
}

const { isSafeObjectKey } = await import("../src/lib/media/validate.ts");
const { mediaFolder } = await import("../src/db/schema.ts");

// Child tables come first. Composite and non-id primary keys are declared explicitly.
export const tablePolicies = [
  ["alert_reads", "delete", "user_id", "alert_key"],
  ["passenger_documents", "delete"],
  ["passengers", "delete"],
  ["quota_movements", "delete"],
  ["operation_deadlines", "delete"],
  ["operation_notes", "delete"],
  ["operation_attachments", "delete"],
  ["operation_audit", "delete"],
  ["bookings", "delete"],
  ["departure_operations", "delete", "departure_id"],
  ["advisors", "delete"],
  ["agencies", "delete"],
  ["program_rates", "delete"],
  ["supplements", "delete"],
  ["itinerary_days", "delete"],
  ["program_list_items", "delete"],
  ["program_hotels", "delete"],
  ["optional_tours", "delete"],
  ["program_media", "delete"],
  ["program_downloads", "delete", "program_id", "kind"],
  ["program_related", "delete", "program_id", "related_id"],
  ["program_zones", "delete", "program_id", "zone_id"],
  ["program_card_promotions", "delete", "program_id", "promotion_id"],
  ["program_optional_tours", "delete", "program_id", "tour_id"],
  ["program_countries", "delete", "program_id", "country_id"],
  ["program_airlines", "delete", "program_id", "airline_id"],
  ["quota_history", "delete"],
  ["state_changes", "program-history"],
  ["departures", "delete"],
  ["programs", "delete"],
  ["media_video_uploads", "delete", "object_key"],
  ["media_assets", "unused-media"],
  ["sessions", "other-sessions"],
  ["users", "other-users"],
  ["banners", "keep"],
  ["banner_slides", "keep"],
  ["promotions", "keep"],
  ["zones", "keep"],
  ["destinations", "keep"],
  ["countries", "keep"],
  ["categories", "keep"],
  ["airlines", "keep"],
  ["hotel_categories", "keep"],
  ["origins", "keep"],
  ["cruise_lines", "keep"],
  ["tour_catalog", "keep"],
  ["settings", "keep"],
  ["blog_posts", "keep"],
  ["blog_sync_runs", "keep"],
  ["cms_audit_events", "keep"],
] as const;

const TABLE_NAMES: string[] = tablePolicies.map(([table]) => table).sort();
const JOURNAL = "reset_develop_object_cleanup";
const RESET_LOCK = "megatravel:reset-develop";
const JOB_LOCKS = ["megatravel:admin:create", "megatravel:retire-departures", "megatravel:sync-mega-blog"];
const DEVELOP_PREFIX = "develop/";
const AIRLINE_LOGO_PREFIX = `${DEVELOP_PREFIX}aerolineas/`;
const PUBLIC_FOLDERS = new Set<string>([...mediaFolder.enumValues, "descargables", "mega-blog"]);
const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const LEGACY_ATTACHMENT = new RegExp(`^operations/${UUID}/${UUID}\\.jpg$`);
const RETAINED_ASSET_IDS = `
  SELECT media_asset_id FROM banners WHERE media_asset_id IS NOT NULL
  UNION SELECT mobile_media_asset_id FROM banners WHERE mobile_media_asset_id IS NOT NULL
  UNION SELECT media_asset_id FROM banner_slides
  UNION SELECT media_asset_id FROM tour_catalog WHERE media_asset_id IS NOT NULL
`;

type Client = {
  query: <Row = Record<string, unknown>>(sql: string, values?: unknown[]) => Promise<{ rows: Row[]; rowCount: number | null }>;
  close: () => Promise<void>;
};
type Target = "public" | "private";
type ObjectRef = { target: Target; key: string };
type PublicObject = { key: string; bytes: number };

export type ResetStorage = {
  identity: string;
  listPublic: () => AsyncIterable<PublicObject>;
  deleteObject: (target: Target, key: string) => Promise<void>;
  close?: () => void;
};

type Options = {
  args: string[];
  env: Record<string, string | undefined>;
  connect: () => Promise<Client>;
  openStorage: () => Promise<ResetStorage>;
  output: (line: string) => void;
  error: (line: string) => void;
};

class ResetError extends Error {}

export async function connectResetDatabase(connectionString: string): Promise<Client> {
  const pool = drizzle({ connection: { connectionString, connectionTimeoutMillis: 3_000, max: 1 } }).$client;
  pool.on("error", () => undefined);
  try {
    const client = await pool.connect();
    client.on("error", () => undefined);
    return {
      query: client.query.bind(client),
      async close() {
        client.release();
        await pool.end();
      },
    };
  } catch (error) {
    await pool.end().catch(() => undefined);
    throw error;
  }
}

function unsafePrivateKey(key: string) {
  return !isSafeObjectKey(key) || !(key.startsWith(DEVELOP_PREFIX) || LEGACY_ATTACHMENT.test(key));
}

async function relations(client: Client) {
  const { rows } = await client.query<{ name: string }>(`
    SELECT relname AS name FROM pg_class
    WHERE relnamespace = current_schema()::regnamespace AND relkind IN ('r', 'p')
  `);
  const names = new Set(rows.map(({ name }) => name));
  const journal = names.delete(JOURNAL);
  if (names.size !== TABLE_NAMES.length || TABLE_NAMES.some((name) => !names.has(name))) {
    throw new ResetError("UNCLASSIFIED_SCHEMA");
  }
  return journal;
}

async function transaction<T>(client: Client, readOnly: boolean, work: () => Promise<T>): Promise<T> {
  await client.query(readOnly ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY" : "BEGIN");
  try {
    await client.query("SET LOCAL lock_timeout = '3s'");
    if (!readOnly) {
      for (const name of JOB_LOCKS) {
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [name]);
      }
      await client.query(`LOCK TABLE ${TABLE_NAMES.join(", ")} IN EXCLUSIVE MODE`);
    }
    const result = await work();
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  }
}

type User = { id: string; email: string; role: string; active: boolean; display_name: string | null };

async function findKeepUser(client: Client, email: string) {
  const { rows: users } = await client.query<User>("SELECT id, email, role, active, display_name FROM users ORDER BY email, id");
  const matching = users.filter((user) => user.email.trim().toLowerCase() === email);
  const [keep] = matching;
  if (matching.length !== 1 || !keep.active || keep.role !== "administrador") {
    throw new ResetError("KEEP_ADMIN_REQUIRED");
  }
  return { users, keep };
}

async function retainedContent(client: Client) {
  const { rows } = await client.query<{ key: string | null; url: string | null }>(`
    SELECT flag_key AS key, NULL AS url FROM countries
    UNION ALL SELECT logo_key, NULL FROM airlines
    UNION ALL SELECT object_key, NULL FROM media_assets WHERE starts_with(object_key, $1)
    UNION ALL SELECT image_key, article_url FROM blog_posts
    UNION ALL SELECT NULL, general_terms_url FROM settings
    UNION ALL SELECT NULL, link_url FROM banners
    UNION ALL SELECT NULL, link_url FROM banner_slides
  `, [AIRLINE_LOGO_PREFIX]);
  const directKeys = new Set<string>();
  for (const { key, url } of rows) {
    if (key) directKeys.add(key);
    const path = url && URL.parse(url, "https://reset.invalid")?.pathname;
    if (path) {
      // Retained URLs can use a public base path ahead of the environment prefix.
      const match = /\/(develop\/.*)$/.exec(path);
      if (match) directKeys.add(match[1]);
    }
  }
  return directKeys;
}

type Policy = typeof tablePolicies[number][1];

function deletionFilter(policy: Policy, keepId: string, directKeys: Set<string>): [string, unknown[]] {
  switch (policy) {
    case "delete": return ["TRUE", []];
    case "keep": return ["FALSE", []];
    case "program-history": return ["entity IN ('program', 'departure')", []];
    case "other-users": return ["id <> $1", [keepId]];
    case "other-sessions": return ["user_id <> $1", [keepId]];
    case "unused-media": return [
      `id NOT IN (${RETAINED_ASSET_IDS}) AND (object_key IS NULL OR object_key <> ALL($1::text[]))`,
      [[...directKeys]],
    ];
  }
}

async function publicReferences(client: Client, directKeys: Set<string>, afterReset: boolean) {
  const source = afterReset
    ? `SELECT object_key FROM media_assets UNION SELECT object_key FROM program_downloads
       UNION SELECT object_key FROM media_video_uploads`
    : `SELECT object_key FROM media_assets WHERE id IN (${RETAINED_ASSET_IDS})`;
  const { rows } = await client.query<{ object_key: string | null }>(source);
  return new Set([...directKeys, ...rows.flatMap(({ object_key }) => object_key ? [object_key] : [])]);
}

async function publicInventory(storage: ResetStorage, references: Set<string>) {
  const groups = new Map<string, { drop: number; dropBytes: number; keep: number; keepBytes: number }>();
  const objects: ObjectRef[] = [];
  const seen = new Set<string>();
  for await (const { key, bytes } of storage.listPublic()) {
    if (!key.startsWith(DEVELOP_PREFIX) || seen.has(key)) continue;
    seen.add(key);
    const [, folder] = key.split("/");
    const group = PUBLIC_FOLDERS.has(folder) ? folder : "otros";
    const counts = groups.get(group) ?? { drop: 0, dropBytes: 0, keep: 0, keepBytes: 0 };
    if (references.has(key) || key.startsWith(AIRLINE_LOGO_PREFIX) || !isSafeObjectKey(key)) {
      counts.keep++;
      counts.keepBytes += bytes;
    } else {
      counts.drop++;
      counts.dropBytes += bytes;
      objects.push({ target: "public", key });
    }
    groups.set(group, counts);
  }
  return { groups, objects };
}

async function attachmentKeys(client: Client) {
  // Passenger documents store metadata only. Operation attachments carry the private object keys.
  const { rows } = await client.query<{ storage_key: string }>("SELECT DISTINCT storage_key FROM operation_attachments");
  return rows.map(({ storage_key }) => storage_key);
}

async function readPlan(client: Client, keepId: string, storage: ResetStorage) {
  const directKeys = await retainedContent(client);
  const tables = [];
  const digest = createHash("sha256").update(JSON.stringify(["keep", keepId]) + "\n");
  for (const [table, policy, ...primary] of tablePolicies) {
    const [where, values] = deletionFilter(policy, keepId, directKeys);
    const { rows: [total] } = await client.query<{ count: string }>(`SELECT count(*) FROM ${table}`);
    let drop = 0;
    if (policy !== "keep") {
      const columns = primary.length ? primary.join(", ") : "id";
      const { rows } = await client.query<{ identity: string }>(`
        SELECT jsonb_build_array(${columns})::text COLLATE "C" AS identity
        FROM ${table} WHERE ${where} ORDER BY identity
      `, values);
      drop = rows.length;
      for (const { identity } of rows) digest.update(JSON.stringify([table, identity]) + "\n");
    }
    tables.push({ table, where, values, drop, keep: Number(total.count) - drop });
  }
  const references = await publicReferences(client, directKeys, false);
  const { groups, objects } = await publicInventory(storage, references);
  const privateKeys = await attachmentKeys(client);
  const privateObjects = privateKeys.filter((key) => !unsafePrivateKey(key));
  objects.push(...privateObjects.map((key): ObjectRef => ({ target: "private", key })));
  for (const key of objects.map(({ target, key }) => JSON.stringify([target, key])).sort()) digest.update(key + "\n");
  return { tables, groups, objects, digest: digest.digest("hex"), privateKeep: privateKeys.length - privateObjects.length };
}

function userLabel({ email, role, display_name }: User) {
  const at = email.lastIndexOf("@");
  const initial = /^[\p{L}\p{N}]/u.exec(email)?.[0] ?? "*";
  const domain = at >= 0 && /^[a-z0-9.-]+$/i.test(email.slice(at + 1)) ? email.slice(at + 1) : "invalid";
  const name = (display_name ?? "")
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ")
    .replace(/\b(?:https?:\/\/\S+|[^@\s]+@[^@\s]+)\b/gi, "[redacted]");
  return `${role} ${JSON.stringify(name)} ${initial}***@${domain}`;
}

async function reportPlan(client: Client, plan: Awaited<ReturnType<typeof readPlan>>, users: User[], keepId: string, journal: boolean, output: Options["output"]) {
  for (const row of plan.tables) output(`table ${row.table} delete=${row.drop} keep=${row.keep}`);
  for (const [folder, group] of [...plan.groups].sort(([a], [b]) => a.localeCompare(b))) {
    output(`public ${folder} delete=${group.drop} delete_bytes=${group.dropBytes} keep=${group.keep} keep_bytes=${group.keepBytes}`);
  }
  output(`private delete=${plan.objects.filter(({ target }) => target === "private").length} keep=${plan.privateKeep}`);
  const { rows } = await client.query<{ id: string; url: string }>(`
    SELECT id, link_url AS url FROM banners WHERE link_url IS NOT NULL
    UNION ALL SELECT banner_id, link_url FROM banner_slides WHERE link_url IS NOT NULL
  `);
  const linked = new Set(rows.filter(({ url }) =>
    /^\/programas\/[^/]+\/?$/.test(URL.parse(url, "https://reset.invalid")?.pathname ?? ""),
  ).map(({ id }) => id));
  output(`banners_with_program_links count=${linked.size}`);
  for (const user of users) output(`user ${user.id === keepId ? "keep" : "delete"} ${userLabel(user)}`);
  output(`plan_totals rows=${plan.tables.reduce((sum, row) => sum + row.drop, 0)} cleanup_pending=${Number(journal)}`);
  output(`reset_plan digest=${plan.digest}`);
}

async function applyPlan(client: Client, plan: Awaited<ReturnType<typeof readPlan>>, storage: ResetStorage) {
  // Persist exact keys with the SQL reset, so a new process can finish after a crash or a partial R2 failure.
  await client.query(`CREATE TABLE ${JOURNAL} (
    target text NOT NULL CHECK (target IN ('public', 'private')),
    key text NOT NULL,
    storage_identity text NOT NULL,
    PRIMARY KEY (target, key)
  )`);
  await client.query(`INSERT INTO ${JOURNAL} (target, key, storage_identity)
    SELECT item.target, item.key, $2 FROM jsonb_to_recordset($1::jsonb) AS item(target text, key text)`,
  [JSON.stringify(plan.objects), storage.identity]);
  for (const { table, where, values, drop } of plan.tables) {
    if (!drop) continue;
    if ((await client.query(`DELETE FROM ${table} WHERE ${where}`, values)).rowCount !== drop) {
      throw new ResetError("PLAN_CHANGED");
    }
  }
  return plan.tables.reduce((sum, row) => sum + row.drop, 0);
}

function isMissingObject(error: unknown) {
  const { name, $metadata } = (error ?? {}) as { name?: string; $metadata?: { httpStatusCode?: number } };
  return name === "NoSuchKey" || (name === "NotFound" && $metadata?.httpStatusCode === 404);
}

async function cleanObjects(client: Client, storage: ResetStorage) {
  const counts = { public: 0, private: 0, failed: 0, referenced: 0 };
  const { rows: pending } = await client.query<(ObjectRef & { storage_identity: string })>(
    `SELECT target, key, storage_identity FROM ${JOURNAL} ORDER BY target, key`,
  );
  if (pending.some(({ storage_identity }) => storage_identity !== storage.identity)) {
    throw new ResetError("STORAGE_TARGET_CHANGED");
  }
  // Recheck references under write locks for each bounded batch. A retry may occur long after the reset.
  for (let offset = 0; offset < pending.length; offset += 16) {
    await transaction(client, false, async () => {
      const keys = await publicReferences(client, await retainedContent(client), true);
      const privateKeys = new Set(await attachmentKeys(client));
      const completed = await Promise.all(pending.slice(offset, offset + 16).map(async ({ target, key }) => {
        if (target === "public" ? !key.startsWith(DEVELOP_PREFIX) || !isSafeObjectKey(key) : unsafePrivateKey(key)) {
          counts.failed++;
          return null;
        }
        const retained = target === "public" ? keys.has(key) || key.startsWith(AIRLINE_LOGO_PREFIX) : privateKeys.has(key);
        if (retained) {
          counts.referenced++;
          return { target, key };
        }
        try {
          await storage.deleteObject(target, key);
        } catch (error) {
          if (!isMissingObject(error)) {
            counts.failed++;
            return null;
          }
        }
        counts[target]++;
        return { target, key };
      }));
      await client.query(`DELETE FROM ${JOURNAL} AS pending USING
        jsonb_to_recordset($1::jsonb) AS done(target text, key text)
        WHERE pending.target = done.target AND pending.key = done.key`,
      [JSON.stringify(completed.filter((item) => item !== null))]);
    });
  }
  if (counts.failed === 0) await client.query(`DROP TABLE ${JOURNAL}`);
  return counts;
}

export async function runReset({ args, env, connect, openStorage, output, error }: Options): Promise<number> {
  let client: Client | undefined;
  let storage: ResetStorage | undefined;
  try {
    if (env.RAILWAY_ENVIRONMENT_NAME !== "develop") throw new ResetError("WRONG_ENVIRONMENT");
    const [mode] = args;
    if (args.length > 1 || (mode && mode !== "--apply" && mode !== "--objects-only")) {
      throw new ResetError("INVALID_ARGUMENTS");
    }
    const keepEmail = env.RESET_KEEP_EMAIL?.trim().toLowerCase();
    if (!keepEmail) throw new ResetError("KEEP_EMAIL_REQUIRED");
    if (mode === "--apply" && !/^[0-9a-f]{64}$/.test(env.RESET_DIGEST ?? "")) {
      throw new ResetError("RESET_DIGEST_REQUIRED");
    }
    client = await connect();
    const db = client;
    if (mode) {
      const { rows: [lock] } = await db.query<{ locked: boolean }>("SELECT pg_try_advisory_lock(hashtext($1)) AS locked", [RESET_LOCK]);
      if (!lock.locked) throw new ResetError("RESET_BUSY");
    }
    const result = await transaction(db, !mode, async () => {
      const { users, keep } = await findKeepUser(db, keepEmail);
      const journal = await relations(db);
      if (mode === "--objects-only") return { rows: 0, journal };
      if (mode === "--apply" && journal) throw new ResetError("CLEANUP_PENDING");
      storage = await openStorage();
      const plan = await readPlan(db, keep.id, storage);
      if (mode === "--apply") {
        if (plan.digest !== env.RESET_DIGEST) throw new ResetError("PLAN_CHANGED");
        return { rows: await applyPlan(db, plan, storage), journal: true };
      }
      await reportPlan(db, plan, users, keep.id, journal, output);
      return null;
    });
    if (!result) return 0;
    const counts = result.journal
      ? await cleanObjects(db, storage ??= await openStorage())
      : { public: 0, private: 0, failed: 0, referenced: 0 };
    const totals = `rows=${result.rows} public=${counts.public} private=${counts.private} failed=${counts.failed} referenced=${counts.referenced}`;
    if (counts.failed) {
      error(`reset_error OBJECT_CLEANUP_PENDING ${totals}`);
      return 1;
    }
    output(`reset_ok ${totals}`);
    return 0;
  } catch (failure) {
    const { code } = (failure ?? {}) as { code?: unknown };
    const state = typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) ? ` ${code}` : "";
    error(`reset_error ${failure instanceof ResetError ? failure.message : `FAILED${state}`}`);
    return 1;
  } finally {
    storage?.close?.();
    await client?.close().catch(() => undefined);
  }
}

async function openCliStorage(): Promise<ResetStorage> {
  const { boundedR2, createR2Connection } = await import("../src/lib/media/storage.ts");
  const publicR2 = createR2Connection({ bucket: "R2_BUCKET", accessKeyId: "R2_ACCESS_KEY_ID", secretAccessKey: "R2_SECRET_ACCESS_KEY" });
  const privateR2 = createR2Connection({ bucket: "R2_PRIVATE_BUCKET", accessKeyId: "R2_PRIVATE_ACCESS_KEY_ID", secretAccessKey: "R2_PRIVATE_SECRET_ACCESS_KEY" });
  if (publicR2.bucket === privateR2.bucket) throw new ResetError("STORAGE_BUCKETS_MUST_DIFFER");
  return {
    identity: createHash("sha256").update(JSON.stringify([process.env.R2_ENDPOINT, publicR2.bucket, privateR2.bucket])).digest("hex"),
    async *listPublic() {
      let token: string | undefined;
      do {
        const page = await boundedR2((abortSignal) => publicR2.client.send(new ListObjectsV2Command({
          Bucket: publicR2.bucket, Prefix: DEVELOP_PREFIX, ContinuationToken: token,
        }), { abortSignal }));
        for (const item of page.Contents ?? []) {
          if (item.Key) yield { key: item.Key, bytes: item.Size ?? 0 };
        }
        token = page.NextContinuationToken;
      } while (token);
    },
    async deleteObject(target, key) {
      const { client, bucket } = target === "public" ? publicR2 : privateR2;
      await boundedR2((abortSignal) => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), { abortSignal }));
    },
    close() {
      publicR2.client.destroy();
      privateR2.client.destroy();
    },
  };
}

if (import.meta.main) {
  process.exitCode = await runReset({
    args: process.argv.slice(2),
    env: process.env,
    async connect() {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) throw new ResetError("DATABASE_URL_MISSING");
      return connectResetDatabase(connectionString);
    },
    openStorage: openCliStorage,
    output: (line) => process.stdout.write(`${line}\n`),
    error: (line) => process.stderr.write(`${line}\n`),
  });
}
