import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { asc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, expect, test } from "vitest";
import { blogPosts, blogSyncRuns } from "../src/db/schema";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for database tests");

const dbName = `sync_mega_blog_${randomBytes(6).toString("hex")}`;
const dbUrl = new URL(testDatabaseUrl);
dbUrl.pathname = `/${dbName}`;
const server = drizzle(testDatabaseUrl);
const db = drizzle(dbUrl.href);
db.$client.on("error", () => {});

// No real network: the child gets a preload that answers DNS with a public IP and serves the blog page from a
// file (thumbnails get 404, so image_key stays null and R2 is never called).
const dir = mkdtempSync(join(tmpdir(), "sync-mega-blog-"));
const htmlFile = join(dir, "blog.html");
const preload = join(dir, "preload.mjs");
writeFileSync(preload, `
const dns = process.getBuiltinModule("node:dns/promises");
dns.lookup = async () => [{ address: "93.184.216.34", family: 4 }];
const { readFileSync } = process.getBuiltinModule("node:fs");
const { Readable } = process.getBuiltinModule("node:stream");
process.getBuiltinModule("node:https").request = (url, _, onResponse) => ({ on: () => ({ end: () => {
  const ok = String(url) === "https://www.megatravel.pe/es/blog";
  onResponse(Object.assign(Readable.from(ok ? [readFileSync(${JSON.stringify(htmlFile)})] : []), { statusCode: ok ? 200 : 404, headers: {} }));
} }) });
process.getBuiltinModule("node:module").syncBuiltinESMExports();
`);
const NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --import=${pathToFileURL(preload).href}`.trim();
const fixture = readFileSync("docs/specs/005-medios-promocion/fixtures/mega-blog.html", "utf8");

beforeAll(async () => {
  await server.execute(sql.raw(`create database "${dbName}"`));
  await migrate(db, { migrationsFolder: "./drizzle" });
});

afterAll(async () => {
  await db.$client.end();
  await server.execute(sql.raw(`drop database if exists "${dbName}" with (force)`));
  await server.$client.end();
});

type Run = { code: number; stdout: string; stderr: string };
function syncBlog(args: string[] = []) {
  return new Promise<Run>((resolve) => {
    execFile("npm", ["run", "--silent", "sync:blog", "--", ...args],
      { env: { ...process.env, DATABASE_URL: dbUrl.href, MEGA_BLOG_URL: "https://www.megatravel.pe/es/blog", NODE_OPTIONS } },
      (error, stdout, stderr) => resolve({ code: error ? Number(error.code) : 0, stdout, stderr }));
  });
}
const posts = () => db.select().from(blogPosts).orderBy(asc(blogPosts.position));

test("syncs, then skips under 120 h, then with --force and 0 posts exits 1 keeping the previous rows", async () => {
  writeFileSync(htmlFile, fixture);
  expect(await syncBlog()).toEqual({ code: 0, stdout: "sync:blog status=ok items=6\n", stderr: "" });
  const saved = await posts();
  expect(saved.map((p) => p.imageKey)).toEqual(Array(6).fill(null));

  expect(await syncBlog()).toEqual({ code: 0, stdout: "sync:blog status=skipped items=0\n", stderr: "" });

  writeFileSync(htmlFile, fixture.replaceAll("dev-blog-results", "blog-results-v2"));
  expect(await syncBlog(["--force"])).toEqual({ code: 1, stdout: "", stderr: "sync:blog status=error items=0 error=NO_POSTS\n" });
  expect(await posts()).toEqual(saved);
  const runs = await db.select().from(blogSyncRuns).orderBy(asc(blogSyncRuns.ranAt));
  expect(runs.map((r) => [r.status, r.source, r.actor, r.errorCode])).toEqual([
    ["ok", "automatico", "sync-mega-blog", null], ["error", "automatico", "sync-mega-blog", "NO_POSTS"]]);
}, 60_000);
