import { readFileSync } from "node:fs";
import { lookup } from "node:dns/promises";
import type { RequestOptions } from "node:https";
import { request } from "node:https";
import { Readable } from "node:stream";
import { asc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { syncMegaBlogAction } from "../../app/admin/mega-blog/actions";
import { getDb } from "../../db/client";
import { ForbiddenError, requireRole } from "../auth/dal";
import { blogPosts, blogSyncRuns } from "../../db/schema";
import { getMegaBlogPosts, getMegaBlogStatus, getPublicMegaBlogPosts, syncMegaBlog } from "./blog";
import { putMediaObject } from "./storage";

vi.mock("node:dns/promises", () => ({ lookup: vi.fn() }));
vi.mock("node:https", () => ({ request: vi.fn() }));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn(), updateTag: vi.fn() }));
vi.mock(import("../auth/dal"), async (importOriginal) => ({ ...(await importOriginal()), requireRole: vi.fn() }));
vi.mock("./storage", () => ({ putMediaObject: vi.fn(), publicMediaUrl: (key: string) => `https://media.test/${key}` }));

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required for database tests");
const blogDb = `megatravel_test_blog_${process.pid}`;
const server = drizzle({ connection: url });
const db = () => getDb();
const BLOG = "https://www.megatravel.pe/es/blog";
const fixture = readFileSync("docs/specs/005-medios-promocion/fixtures/mega-blog.html", "utf8");
const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#c00" } }).png().toBuffer();

type Route = (href: string) => Response;
let route: Route;
const fetchMock = vi.fn<(input: URL, init: RequestOptions) => Promise<Response>>(async (input) => route(input.href));
// `https.request` stub that answers through `route` with a Node stream, as the real client does.
const requestMock = vi.mocked(request).mockImplementation(((input: URL, init: RequestOptions, onResponse: (res: unknown) => void) => {
  const req = { on: (_: string, onError: (e: unknown) => void) => ({ end: () => void fetchMock(input, init).then((r) => onResponse(
    Object.assign(Readable.fromWeb((r.body ?? new Blob().stream()) as never), { statusCode: r.status, headers: Object.fromEntries(r.headers) }),
  ), onError) }) };
  return req;
}) as never);
const redirect = (location: string) => new Response(null, { status: 302, headers: { location } });
const page = (href: string) => (href === BLOG ? new Response(fixture) : new Response(png));
const auto = { source: "automatico" as const, actor: "sync-mega-blog", force: true };
const rows = () => db().select().from(blogPosts).orderBy(asc(blogPosts.position));
const runs = () => db().select().from(blogSyncRuns).orderBy(asc(blogSyncRuns.ranAt));

beforeAll(async () => {
  for (const ddl of [`drop database if exists "${blogDb}"`, `create database "${blogDb}"`]) await server.execute(sql.raw(ddl));
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(url), { pathname: `/${blogDb}` }).href);
  await migrate(db(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await db().execute(sql`truncate ${blogPosts}, ${blogSyncRuns}`);
  vi.stubEnv("MEGA_BLOG_URL", BLOG);
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "develop");
  fetchMock.mockClear();
  requestMock.mockClear();
  vi.mocked(putMediaObject).mockReset();
  vi.mocked(lookup).mockReset().mockResolvedValue([{ address: "93.184.216.34", family: 4 }] as never);
  route = page;
});

afterAll(async () => {
  await db().$client.end();
  await server.execute(sql.raw(`drop database "${blogDb}"`));
  await server.$client.end();
  vi.unstubAllEnvs();
});

test("replaces blog_posts with the 6 latest posts and WebP thumbnails in R2, logging an ok run", async () => {
  expect(await syncMegaBlog(auto)).toMatchObject({ status: "ok", itemsCount: 6 });
  const saved = await rows();
  expect(saved.map((r) => [r.position, r.guid])).toEqual(
    ["2118", "2109", "2094", "2037", "2034", "2019"].map((id, i) => [i + 1, `/es/blog/post/${id}`]));
  expect(saved.every((r) => /^develop\/mega-blog\/[0-9a-f]{32}\.webp$/.test(r.imageKey ?? ""))).toBe(true);
  expect(vi.mocked(putMediaObject).mock.calls[0][2]).toBe("image/webp");
  expect(fetchMock.mock.calls[0][1]).toMatchObject({ headers: { "user-agent": expect.stringContaining("MegatravelWeb") } });
  expect((await getMegaBlogPosts())[0]).toMatchObject({ guid: "/es/blog/post/2118", imageUrl: expect.stringMatching(/^https:\/\/media\.test\/develop\/mega-blog\//) });
  expect(await getMegaBlogStatus()).toMatchObject({ lastRun: { status: "ok", source: "automatico", itemsCount: 6, errorCode: null } });
});

test("a manual run within 60 s is rate limited without touching the network; automatic runs skip under 120 h unless forced", async () => {
  expect(await syncMegaBlog({ source: "manual", actor: "u1", force: true })).toMatchObject({ status: "ok" });
  const calls = fetchMock.mock.calls.length;
  expect(await syncMegaBlog({ source: "manual", actor: "u1", force: true })).toEqual({ status: "rate_limited" });
  expect(await syncMegaBlog({ source: "automatico", actor: "cron" })).toMatchObject({ status: "skipped" });
  expect(fetchMock.mock.calls.length).toBe(calls);
  await db().update(blogSyncRuns).set({ ranAt: new Date(Date.now() - 121 * 3_600_000) });
  expect(await syncMegaBlog({ source: "manual", actor: "u1", force: true })).toMatchObject({ status: "ok" });
  expect(await runs()).toHaveLength(2);
});

test.each([
  ["0 valid posts (redesigned markup)", () => new Response(fixture.replaceAll("dev-post", "x").replaceAll("lazy-img", "y")), "NO_POSTS"],
  ["an HTTP error", () => new Response("down", { status: 503 }), "HTTP_503"],
  ["a body over 1 MB", () => new Response("x".repeat(1_048_577)), "TOO_LARGE"],
  ["a redirect to http:", () => redirect("http://www.megatravel.pe/es/blog"), "UNSAFE_REDIRECT"],
  ["a redirect to the metadata IP", () => redirect("https://169.254.169.254/latest"), "UNSAFE_REDIRECT"],
  ["a redirect to another host", () => redirect("https://evil.example/es/blog"), "UNSAFE_REDIRECT"],
  ["more than 3 redirects", () => redirect(`${BLOG}?again`), "UNSAFE_REDIRECT"],
  ["a network failure", () => { throw new TypeError("fetch failed"); }, "FETCH_FAILED"],
])("%s fails, keeps the previous rows and logs a sanitised error", async (_, html, errorCode) => {
  await syncMegaBlog(auto);
  const before = await rows();
  route = (href) => (href.startsWith(BLOG) ? html() : page(href));
  expect(await syncMegaBlog(auto)).toEqual({ status: "error", errorCode });
  expect(await rows()).toEqual(before);
  expect((await runs()).map((r) => [r.status, r.errorCode, r.itemsCount])).toEqual([["ok", null, 6], ["error", errorCode, 0]]);
});

test("pins each connection to the validated IP, so a DNS rebind to a private address cannot be reached", async () => {
  vi.mocked(lookup).mockResolvedValueOnce([{ address: "93.184.216.34", family: 4 }] as never)
    .mockResolvedValue([{ address: "127.0.0.1", family: 4 }] as never);
  expect(await syncMegaBlog(auto)).toMatchObject({ status: "ok", itemsCount: 6 });
  expect(requestMock).toHaveBeenCalledTimes(1); // thumbnails rebound to 127.0.0.1 never connect
  const [input, init] = fetchMock.mock.calls[0];
  expect([input.href, init.servername, init.headers]).toEqual([BLOG, undefined, { "user-agent": expect.any(String) }]);
  const answer = (all: boolean) => new Promise((ok) => init.lookup!("www.megatravel.pe", { all }, (...r) => ok(r)));
  expect(await answer(false)).toEqual([null, "93.184.216.34", 4]);
  expect(await answer(true)).toEqual([null, [{ address: "93.184.216.34", family: 4 }], 4]);
});

test("never reuses a pooled keep-alive socket: the next sync to the same host resolves and connects to its new IP", async () => {
  const base = requestMock.getMockImplementation()!;
  const pool = new Map<string, string>(); // emulates Node's keep-alive global agent: host → IP of the open socket
  const connected: string[] = [];
  requestMock.mockImplementation(((input: URL, init: RequestOptions, onResponse: never) => {
    let ip = init.agent === false ? undefined : pool.get(input.host);
    if (!ip) init.lookup!(input.hostname, {}, (_error, address) => { ip = address as string; });
    if (init.agent !== false) pool.set(input.host, ip!);
    connected.push(ip!);
    return base(input, init, onResponse);
  }) as never);
  try {
    expect(await syncMegaBlog(auto)).toMatchObject({ status: "ok" });
    vi.mocked(lookup).mockResolvedValue([{ address: "93.184.216.35", family: 4 }] as never);
    connected.length = 0;
    expect(await syncMegaBlog(auto)).toMatchObject({ status: "ok", itemsCount: 6 });
    expect(connected[0]).toBe("93.184.216.35");
    expect(connected).toEqual(Array(connected.length).fill("93.184.216.35"));
  } finally {
    requestMock.mockImplementation(base);
  }
});

test("the 10 s deadline covers DNS resolution too", async () => {
  const deadline = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValueOnce(deadline.signal);
  vi.mocked(lookup).mockImplementation(() => (queueMicrotask(() => deadline.abort()), new Promise(() => {})) as never);
  expect(await syncMegaBlog(auto)).toEqual({ status: "error", errorCode: "TIMEOUT" });
  expect(timeout).toHaveBeenCalledWith(10_000);
  expect(requestMock).not.toHaveBeenCalled();
  timeout.mockRestore();
});

test("the public read returns at most 6 posts", async () => {
  await db().insert(blogPosts).values([1, 2, 3, 4, 5, 6, 6].map((position) => ({
    guid: `g${position}-${Math.random()}`, title: "t", summary: "s", articleUrl: BLOG, position })));
  expect((await getMegaBlogPosts()).length).toBe(6);
  expect(await getPublicMegaBlogPosts()).toEqual(await getMegaBlogPosts());
  expect(cacheTag).toHaveBeenCalledWith("public-catalog");
  expect(cacheLife).toHaveBeenCalledWith({ stale: 30, revalidate: 60, expire: 60 });
  expect(readFileSync(new URL("./blog.ts", import.meta.url), "utf8")).toMatch(/getPublicMegaBlogPosts\(\) \{\s+"use cache";/);
});

test("follows a safe redirect on the fixed host, revalidating DNS on each hop", async () => {
  route = (href) => (href === `${BLOG}/` ? redirect("/es/blog") : page(href));
  vi.stubEnv("MEGA_BLOG_URL", `${BLOG}/`);
  expect(await syncMegaBlog(auto)).toMatchObject({ status: "ok", itemsCount: 6 });
  expect(vi.mocked(lookup).mock.calls.slice(0, 2).map(([host]) => host)).toEqual(["www.megatravel.pe", "www.megatravel.pe"]);
});

test.each(["http://www.megatravel.pe/es/blog", "https://megatravel.pe/es/blog", "https://www.megatravel.pe:8443/es/blog",
  "https://user:pw@www.megatravel.pe/es/blog", "https://127.0.0.1/es/blog", ""])("rejects MEGA_BLOG_URL %j before any request", async (value) => {
  vi.stubEnv("MEGA_BLOG_URL", value);
  expect(await syncMegaBlog(auto)).toEqual({ status: "error", errorCode: "MEGA_BLOG_URL_INVALID" });
  expect(fetchMock).not.toHaveBeenCalled();
});

test.each(["127.0.0.1", "10.0.0.5", "169.254.169.254", "::1"])("blocks SSRF when the host resolves to %s", async (address) => {
  vi.mocked(lookup).mockResolvedValue([{ address, family: address.includes(":") ? 6 : 4 }] as never);
  expect(await syncMegaBlog(auto)).toEqual({ status: "error", errorCode: "BLOCKED_ADDRESS" });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("an unsafe, oversized or non-image thumbnail leaves image_key null and still saves the post", async () => {
  const bad = [() => redirect("https://127.0.0.1/x.png"), () => new Response(new Uint8Array(5_242_881)), () => new Response("<svg/>")];
  let n = 0;
  route = (href) => (href === BLOG ? new Response(fixture) : bad[Math.min(n++, 2)]());
  expect(await syncMegaBlog(auto)).toMatchObject({ status: "ok", itemsCount: 6 });
  expect((await rows()).map((r) => r.imageKey)).toEqual(Array(6).fill(null));
  expect(putMediaObject).not.toHaveBeenCalled();
});

test("syncMegaBlogAction checks blog.sync before the database or the network and maps the result", async () => {
  vi.mocked(requireRole).mockRejectedValueOnce(new ForbiddenError("FORBIDDEN"));
  expect(await syncMegaBlogAction()).toEqual({ error: "forbidden" });
  vi.mocked(requireRole).mockRejectedValueOnce(new Error("NEXT_REDIRECT"));
  await expect(syncMegaBlogAction()).rejects.toThrow("NEXT_REDIRECT");
  expect(vi.mocked(requireRole).mock.calls[0]).toEqual(["marketing", "administrador"]);
  expect(fetchMock).not.toHaveBeenCalled();
  expect(await runs()).toEqual([]);

  vi.mocked(requireRole).mockResolvedValue({ userId: "u1", role: "marketing" } as never);
  vi.mocked(updateTag).mockClear();
  expect(await syncMegaBlogAction()).toEqual({ status: "ok", itemsCount: 6, syncedAt: expect.any(String) });
  expect(updateTag).toHaveBeenCalledExactlyOnceWith("public-catalog");
  expect(await syncMegaBlogAction()).toEqual({ error: "rate_limited" });
  await db().update(blogSyncRuns).set({ ranAt: new Date(Date.now() - 61_000) });
  route = () => new Response("down", { status: 500 });
  expect(await syncMegaBlogAction()).toEqual({ error: "sync_failed" });
  expect(updateTag).toHaveBeenCalledOnce();
});
