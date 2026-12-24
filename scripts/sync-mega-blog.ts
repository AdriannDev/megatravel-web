// Mega Blog sync (spec 005 R6, P3). Usage: npm run sync:blog [-- --force]
// Skips while the last successful sync is under 120 h old unless --force. Exit code 0 on `ok`/`skipped`;
// 1 on a failed download or 0 valid posts (previous rows kept) or a database error, which fires the cron alert.
import { registerHooks } from "node:module";
import { getDb } from "../src/db/client.ts";

const ACTOR = "sync-mega-blog";

// As in retire-departures.ts, retry extensionless relative imports ("../../db/client") with ".ts" for Node's type stripping.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (!/^\.\.?\/(?:.*\/)?[^./]+$/.test(specifier)) throw error;
      return nextResolve(`${specifier}.ts`, context);
    }
  },
});
const { syncMegaBlog } = await import("../src/lib/media/blog.ts");

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL_MISSING");
  const result = await syncMegaBlog({ source: "automatico", actor: ACTOR, force: process.argv.includes("--force") });
  const items = result.status === "ok" ? result.itemsCount : 0;
  if (result.status !== "error") return void process.stdout.write(`sync:blog status=${result.status} items=${items}\n`);
  process.stderr.write(`sync:blog status=error items=0 error=${result.errorCode}\n`);
  process.exitCode = 1;
}

// Only the SQLSTATE or errno: driver messages may echo query parameters.
function errorCode(error: unknown): string {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: unknown };
  if (typeof code === "string") return code;
  return cause ? errorCode(cause) : "";
}

try {
  await main();
} catch (error) {
  const own = error instanceof Error && /^[A-Z_]+$/.test(error.message) ? error.message : "";
  process.stderr.write(`sync:blog status=error items=0 error=${own || `DATABASE_ERROR ${errorCode(error)}`.trim()}\n`);
  process.exitCode = 1;
} finally {
  if (process.env.DATABASE_URL) await getDb().$client.end();
}
