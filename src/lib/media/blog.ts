/**
 * Mega Blog sync from the HTML of `MEGA_BLOG_URL` (spec 005 §6, R6). Server only.
 * Network work runs inside the locked transaction, before any write, so a failure only adds an `error` run.
 */
import type { LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import type { IncomingMessage } from "node:http";
import { request } from "node:https";
import { isDeepStrictEqual } from "node:util";
import { asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { blogPosts, blogSyncRuns } from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import { hoursSince } from "../content/time";
import { extractMegaBlogPosts } from "./blog-html";
import { optimizeImage } from "./optimize";
import { publicMediaUrl, putMediaObject } from "./storage";
import { isPublicIp, nextRedirectUrl, parseMegaBlogUrl, safeFetchUrl } from "./validate";

const LOCK_KEY = sql`hashtext('megatravel:sync-mega-blog')`;
const MEGA_BLOG_HOST = "www.megatravel.pe";
const USER_AGENT = "Mozilla/5.0 (compatible; MegatravelWeb/1.0)";
const TIMEOUT_MS = 10_000;
const HTML_MAX_BYTES = 1_048_576;
const IMAGE_MAX_BYTES = 5_242_880;
const MANUAL_INTERVAL_SECONDS = 60;
const AUTO_INTERVAL_HOURS = 120;
// Same `{env}` prefix as library uploads (T8 `assets.ts`).
const mediaEnv = () => process.env.RAILWAY_ENVIRONMENT_NAME?.trim().toLowerCase() || "local";

export type SyncSource = "manual" | "automatico";
export type SyncResult =
  | { status: "ok"; itemsCount: number; syncedAt: Date }
  | { status: "error"; errorCode: string }
  | { status: "rate_limited" }
  | { status: "skipped"; lastOkAt: Date };

/** Sanitised failure: only `code` reaches `blog_sync_runs` and the logs. */
class SyncError extends Error {}

/** Rejects with `TIMEOUT` once `signal` aborts, so the deadline also covers steps without native abort (DNS). */
function withDeadline<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  const timedOut = new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(new SyncError("TIMEOUT"))));
  return signal.aborted ? Promise.reject(new SyncError("TIMEOUT")) : Promise.race([work, timedOut]);
}

/** Every DNS answer must be a public unicast address (IP literals were already checked by `safeFetchUrl`). */
async function publicAddress(url: URL): Promise<LookupAddress> {
  const answers = await lookup(url.hostname.replace(/^\[|\]$/g, ""), { all: true, verbatim: true }).catch(() => {
    throw new SyncError("DNS_FAILED");
  });
  if (answers.length === 0 || !answers.every((a) => isPublicIp(a.address))) throw new SyncError("BLOCKED_ADDRESS");
  return answers[0];
}

/**
 * GET that connects only to the validated `pin` (no second DNS query to rebind); SNI and `Host` keep the hostname.
 * `agent: false` opens a fresh socket per hop: a pooled keep-alive socket could point at an earlier IP without `lookup`.
 */
function pinnedGet(url: URL, pin: LookupAddress, signal: AbortSignal): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    request(url, {
      signal, agent: false, headers: { "user-agent": USER_AGENT },
      lookup: (_host, options, done) => done(null, options.all ? [pin] : pin.address, pin.family),
    }, resolve).on("error", reject).end();
  });
}

/** Leaving the loop early destroys the stream. */
async function readLimited(body: AsyncIterable<Uint8Array>, maxBytes: number): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of body) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new SyncError("TOO_LARGE");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

/** R6: manual redirects, each hop revalidated (HTTPS, host, public IP) and pinned, one 10 s deadline (DNS included) and a body cap. */
async function safeFetch(start: URL, maxBytes: number, fixedHost?: string): Promise<Uint8Array> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = start;
  for (let hop = 1; ; hop += 1) {
    try {
      const response = await pinnedGet(url, await withDeadline(publicAddress(url), signal), signal);
      const status = response.statusCode ?? 0;
      if (status >= 200 && status < 300) return await readLimited(response, maxBytes);
      response.destroy();
      if (status < 300 || status >= 400) throw new SyncError(`HTTP_${status}`);
      const next = nextRedirectUrl(url, response.headers.location ?? null, hop, fixedHost);
      if (!next) throw new SyncError("UNSAFE_REDIRECT");
      url = next;
    } catch (error) {
      throw error instanceof SyncError ? error : new SyncError(signal.aborted ? "TIMEOUT" : "FETCH_FAILED");
    }
  }
}

/** Thumbnail → WebP in R2 (`{env}/mega-blog/{sha256 prefix}.webp`); null on any failure (R6). */
async function storeThumbnail(imageUrl: string | null): Promise<string | null> {
  const url = imageUrl ? safeFetchUrl(imageUrl) : null;
  if (!url) return null;
  try {
    const image = await optimizeImage(await safeFetch(url, IMAGE_MAX_BYTES), "tours_opcionales"); // 900 px profile
    if (!image) return null;
    const key = `${mediaEnv()}/mega-blog/${image.sha256.slice(0, 32)}.webp`;
    await putMediaObject(key, image.data, "image/webp");
    return key;
  } catch {
    return null;
  }
}

async function download() {
  const url = parseMegaBlogUrl(process.env.MEGA_BLOG_URL);
  if (!url) throw new SyncError("MEGA_BLOG_URL_INVALID");
  const html = new TextDecoder().decode(await safeFetch(url, HTML_MAX_BYTES, MEGA_BLOG_HOST));
  const posts = extractMegaBlogPosts(html, url.origin);
  if (posts.length === 0) throw new SyncError("NO_POSTS");
  const imageKeys = await Promise.all(posts.map((post) => storeThumbnail(post.imageUrl)));
  return posts.map((post, i) => ({ post, imageKey: imageKeys[i] }));
}

/** Latest run, or the latest `ok` one. */
async function latestRun(db: Pick<ReturnType<typeof getDb>, "select">, onlyOk = false) {
  const { status, source, itemsCount, errorCode, ranAt } = blogSyncRuns;
  const [run] = await db.select({ status, source, itemsCount, errorCode, ranAt }).from(blogSyncRuns)
    .where(onlyOk ? eq(status, "ok") : undefined).orderBy(desc(ranAt)).limit(1);
  return run ?? null;
}

/**
 * R6: serialised with `pg_advisory_xact_lock`; manual runs at most once per 60 s, automatic ones skip while the last
 * `ok` is under 120 h old unless `force`. Replaces `blog_posts` only with 1+ valid posts; every run is logged.
 */
export function syncMegaBlog({ source, actor, force = false }: { source: SyncSource; actor: string; force?: boolean }) {
  return getDb().transaction(async (tx): Promise<SyncResult> => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);
    const now = new Date();
    const last = source === "manual" ? await latestRun(tx) : null;
    if (last && hoursSince(last.ranAt, now) * 3600 < MANUAL_INTERVAL_SECONDS) return { status: "rate_limited" };
    const lastOk = force ? null : await latestRun(tx, true);
    if (lastOk && hoursSince(lastOk.ranAt, now) < AUTO_INTERVAL_HOURS) return { status: "skipped", lastOkAt: lastOk.ranAt };

    const run = { source, actor, ranAt: now };
    let items;
    try {
      items = await download();
    } catch (error) {
      const errorCode = error instanceof SyncError ? error.message : "SYNC_FAILED";
      await tx.insert(blogSyncRuns).values({ ...run, status: "error", errorCode });
      return { status: "error", errorCode };
    }
    const incoming = items.map(({ post, imageKey }, i) => ({
      guid: post.guid, title: post.title, summary: post.summary, category: post.category, articleUrl: post.articleUrl,
      // Noon UTC keeps the calendar date in Lima and any zone from UTC-12 to UTC+11.
      imageKey, publishedAt: new Date(`${post.publishedOn}T12:00:00Z`), position: i + 1,
    }));
    const { guid, title, summary, category, articleUrl, imageKey, publishedAt, position } = blogPosts;
    const current = await tx.select({ guid, title, summary, category, articleUrl, imageKey, publishedAt, position })
      .from(blogPosts).orderBy(asc(position));
    await tx.delete(blogPosts);
    await tx.insert(blogPosts).values(incoming.map((post) => ({ ...post, syncedAt: now })));
    if (!isDeepStrictEqual(current, incoming)) {
      await recordCmsAudit(tx, { entity: "blog", entityId: "mega-blog", actor, action: "sincronizacion",
        record: "Mega Blog", summary: { fields: ["posts"] } });
    }
    await tx.insert(blogSyncRuns).values({ ...run, status: "ok", itemsCount: items.length });
    return { status: "ok", itemsCount: items.length, syncedAt: now };
  });
}

/** Public read: up to 6 posts by position, thumbnail URL resolved (or null). */
export async function getMegaBlogPosts() {
  const rows = await getDb().select().from(blogPosts).orderBy(asc(blogPosts.position)).limit(6);
  return rows.map(({ guid, title, summary, category, articleUrl, imageKey, publishedAt }) => ({
    guid, title, summary, category, articleUrl, publishedAt, imageUrl: imageKey ? publicMediaUrl(imageKey) : null,
  }));
}

/**
 * Spec 005 §11.3 (R12): `getMegaBlogPosts` for `/`, cached ≤ 60 s under the public tag. `next/cache` (also behind
 * `../content/cache`) is loaded here, not at the top: the `sync:blog` cron imports this module with plain Node, which
 * cannot resolve the bare `next/cache` specifier.
 */
export async function getPublicMegaBlogPosts() {
  "use cache";
  const [{ cacheLife, cacheTag }, { PUBLIC_CATALOG_TAG }] = await Promise.all([import("next/cache"), import("../content/cache")]);
  cacheTag(PUBLIC_CATALOG_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  return getMegaBlogPosts();
}

/** CMS (010): last run of any status and time of the last successful one. */
export async function getMegaBlogStatus() {
  const [lastRun, lastOk] = await Promise.all([latestRun(getDb()), latestRun(getDb(), true)]);
  return { lastRun, lastOkAt: lastOk?.ranAt ?? null };
}
