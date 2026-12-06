/**
 * Pure Mega Blog HTML extractor (spec 005 §6, R6; ADR-006: no dependencies). Server only.
 * Linear scan with indexOf (no backtracking regex over the document), limited to `div.mt-20` in `#blogResults.dev-blog-results`.
 */
import { plain } from "../content/export";
import { safeHttpsUrl } from "../content/format";

export type MegaBlogPost = {
  /** Canonical "/es/blog/post/{id}". */
  guid: string;
  title: string;
  summary: string;
  category: string;
  articleUrl: string;
  /** HTTPS `data-src`, or null; downloading it still goes through the anti-SSRF fetch. */
  imageUrl: string | null;
  /** ISO calendar date "YYYY-MM-DD". */
  publishedOn: string;
};

const MAX_POSTS = 6;
const POST_PATH = "/es/blog/post/";
/** Spec 005 §6: articles only on the fixed host (the caller validates `MEGA_BLOG_URL` before fetching). */
const ARTICLE_HOST = "www.megatravel.pe";

type Token =
  | { kind: "open"; name: string; attrs: Map<string, string>; selfClosing: boolean }
  | { kind: "close"; name: string }
  | { kind: "text"; text: string };

/** Splits HTML into tags and text; comments, `<?…?>` and `<!DOCTYPE …>` are skipped. */
function tokenize(html: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      tokens.push({ kind: "text", text: html.slice(i) });
      break;
    }
    if (lt > i) tokens.push({ kind: "text", text: html.slice(i, lt) });
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    let j = lt + 1;
    let quote = "";
    while (j < html.length && (quote || html[j] !== ">")) {
      if (quote ? html[j] === quote : html[j] === '"' || html[j] === "'") quote = quote ? "" : html[j];
      j += 1;
    }
    const body = html.slice(lt + 1, j);
    i = j + 1;
    if (body.startsWith("/")) tokens.push({ kind: "close", name: body.slice(1).trim().toLowerCase() });
    else if (/^[a-z]/i.test(body)) tokens.push(openTag(body));
  }
  return tokens;
}

function openTag(body: string): Token {
  const selfClosing = body.endsWith("/");
  const text = selfClosing ? body.slice(0, -1) : body;
  let i = 0;
  while (i < text.length && !/[\s/]/.test(text[i])) i += 1;
  const attrs = new Map<string, string>();
  while (i < text.length) {
    while (i < text.length && /[\s/]/.test(text[i])) i += 1;
    const nameStart = i;
    while (i < text.length && !/[\s=/]/.test(text[i])) i += 1;
    const name = text.slice(nameStart, i).toLowerCase();
    while (text[i] === " ") i += 1;
    let value = "";
    if (text[i] === "=") {
      i += 1;
      while (text[i] === " ") i += 1;
      const quote = text[i] === '"' || text[i] === "'" ? text[i] : "";
      const start = quote ? i + 1 : i;
      let end = start;
      while (end < text.length && (quote ? text[end] !== quote : !/\s/.test(text[end]))) end += 1;
      value = text.slice(start, end);
      i = end + (quote ? 1 : 0);
    }
    if (name && !attrs.has(name)) attrs.set(name, decodeEntities(value));
  }
  return { kind: "open", name: text.slice(0, text.search(/[\s/]|$/)).toLowerCase(), attrs, selfClosing };
}

const NAMED: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

/** Bounded entity map plus numeric references, decoded once (so "&amp;lt;" stays "&lt;"). */
function decodeEntities(text: string): string {
  return text.replace(/&(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z]{2,4});/gi, (match, ref: string) => {
    if (!ref.startsWith("#")) return NAMED[ref.toLowerCase()] ?? match;
    const code = ref[1] === "x" || ref[1] === "X" ? parseInt(ref.slice(2), 16) : Number(ref.slice(1));
    const valid = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
    return valid ? String.fromCodePoint(code) : "�";
  });
}

/** Decoded text → `plain()` (no "<" left) with collapsed whitespace. */
const clean = (raw: string) => plain(decodeEntities(raw)).replace(/\s+/g, " ").trim();

const MONTHS: Record<string, number> = {
  ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, sept: 9, set: 9, oct: 10, nov: 11, dic: 12,
};

/** Short Spanish date "dd mmm, yyyy" ("04 dic, 2026", "23 sept. 2025") → "YYYY-MM-DD", or null. */
export function parseSpanishShortDate(text: string): string | null {
  const match = /^(\d{1,2}) ([a-z]{3,4})\.?,? (\d{4})$/.exec(text.trim().toLowerCase().replace(/\s+/g, " "));
  const month = match ? MONTHS[match[2]] : undefined;
  if (!match || !month) return null;
  const [day, year] = [Number(match[1]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCDate() === day ? date.toISOString().slice(0, 10) : null;
}

const hasClass = (t: Token, name: string) => t.kind === "open" && (t.attrs.get("class") ?? "").split(/\s+/).includes(name);
const isDiv = (t: Token | undefined, name: string, id?: string) =>
  t?.kind === "open" && t.name === "div" && hasClass(t, name) && (id === undefined || t.attrs.get("id") === id);

/** Tokens inside the div opened at `start` (div nesting) and the index of its closing tag; a self-closing div is empty. */
function divContent(tokens: Token[], start: number): { inner: Token[]; end: number } {
  if ((tokens[start] as { selfClosing: boolean }).selfClosing) return { inner: [], end: start };
  let depth = 0;
  for (let i = start; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.kind === "open" && t.name === "div" && !t.selfClosing) depth += 1;
    if (t.kind === "close" && t.name === "div" && (depth -= 1) === 0) return { inner: tokens.slice(start + 1, i), end: i };
  }
  return { inner: tokens.slice(start + 1), end: tokens.length };
}

/** Raw text of the element opened at `start` and the index of its closing tag. */
function elementText(tokens: Token[], start: number): { text: string; end: number } {
  const name = (tokens[start] as { name: string }).name;
  let text = "";
  let i = start + 1;
  for (; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.kind === "close" && t.name === name) break;
    if (t.kind === "text") text += t.text;
  }
  return { text, end: i };
}

type Draft = {
  id: number; devPost: boolean; href: string; title: string; summary: string; category: string; image: string;
  dates: string[]; spans: string[];
};

/**
 * One card, per the §6 selectors: `a.dev-post` with its sibling block until the parent div closes (date in `b`,
 * `.dev-post-label`), or a "Publicaciones más recientes" link (`img.lazy-img[data-src]`, `h3`, date in `span`).
 * Returns the index of the last token read.
 */
function readCard(tokens: Token[], start: number, id: number, href: string, section: string): { draft: Draft; last: number } {
  const devPost = hasClass(tokens[start], "dev-post");
  const draft: Draft = { id, devPost, href, title: "", summary: "", category: "", image: "", dates: [], spans: [] };
  let depth = 0;
  for (let i = start + 1; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.kind === "close" && ((t.name === "a" && !devPost) || (t.name === "div" && (depth -= 1) < 0))) {
      return finish(draft, devPost, section, i);
    }
    if (t.kind !== "open") continue;
    if (t.name === "div" && !t.selfClosing) depth += 1;
    if (t.name === "a" && t.attrs.get("href")?.startsWith(POST_PATH)) return finish(draft, devPost, section, i - 1);
    if (t.name === "img" && hasClass(t, "lazy-img") && !draft.image) draft.image = t.attrs.get("data-src") ?? "";
    const field = t.name === "h3" ? "title" : t.name === "p" && devPost ? "summary" : devPost && hasClass(t, "dev-post-label") ? "category" : null;
    if (!field && t.name !== (devPost ? "b" : "span")) continue;
    const { text, end } = elementText(tokens, i);
    const value = clean(text);
    if (field) draft[field] ||= value;
    else (parseSpanishShortDate(value) ? draft.dates : draft.spans).push(value);
    i = end;
  }
  return finish(draft, devPost, section, tokens.length);
}

function finish(draft: Draft, devPost: boolean, section: string, last: number) {
  draft.category ||= devPost ? section : (draft.spans.find(Boolean) ?? "");
  return { draft, last };
}

/** HTTPS URL on a DNS name (no IP literal, port or localhost); DNS answers are checked again when fetching. */
function safeImageUrl(value: string): string | null {
  const href = safeHttpsUrl(value);
  const url = href ? new URL(href) : null;
  const host = url?.hostname ?? "";
  if (!url || url.port || !host.includes(".") || /^[\d.]+$|^\[|localhost\.?$|\.$/.test(host)) return null;
  return href;
}

function toPost(draft: Draft, baseUrl: string): MegaBlogPost | null {
  const href = safeHttpsUrl(new URL(draft.href, baseUrl).href);
  const url = href ? new URL(href) : null;
  const articleUrl = url && !url.port && url.hostname === ARTICLE_HOST ? href : null;
  const publishedOn = draft.dates.map(parseSpanishShortDate).find(Boolean) ?? null;
  if (!articleUrl || !draft.title || !publishedOn) return null;
  if (!draft.devPost && !draft.image) return null; // "Publicaciones más recientes" cards always carry their thumbnail
  const { title, summary, category } = draft;
  return { guid: `${POST_PATH}${draft.id}`, title, summary, category, articleUrl, imageUrl: safeImageUrl(draft.image), publishedOn };
}

/** Cards of one `div.mt-20` section, under its `h2` (§6), merged into `posts`. */
function readSection(tokens: Token[], baseUrl: string, posts: Map<number, MegaBlogPost>) {
  let section = "";
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.kind !== "open") continue;
    if (t.name === "h2") {
      const { text, end } = elementText(tokens, i);
      section = clean(text);
      i = end;
      continue;
    }
    const href = t.name === "a" ? (t.attrs.get("href") ?? "") : "";
    const id = /^\/es\/blog\/post\/(\d{1,9})(?:\/|$)/.exec(href)?.[1];
    if (!id || !section) continue;
    const { draft, last } = readCard(tokens, i, Number(id), href, section);
    i = last;
    const post = toPost(draft, baseUrl);
    if (!post) continue;
    const previous = posts.get(draft.id);
    const best = !previous || (!previous.summary && post.summary) ? post : previous;
    const other = best === post ? previous : post;
    posts.set(draft.id, other ? { ...best, category: best.category || other.category, imageUrl: best.imageUrl ?? other.imageUrl } : best);
  }
}

/**
 * R6: up to 6 most recent valid posts from the `div.mt-20` sections of `#blogResults.dev-blog-results` (category
 * cards plus "Publicaciones más recientes"), deduplicated by post ID keeping the most complete fields, ordered by
 * date then ID, newest first. Returns [] when the markup has no valid post (the caller treats it as a failed sync).
 */
export function extractMegaBlogPosts(html: string, baseUrl: string): MegaBlogPost[] {
  const all = tokenize(html);
  const root = all.findIndex((t) => isDiv(t, "dev-blog-results", "blogResults"));
  const tokens = root === -1 ? [] : divContent(all, root).inner;
  const posts = new Map<number, MegaBlogPost>();
  for (let i = 0; i < tokens.length; i += 1) {
    if (!isDiv(tokens[i], "mt-20")) continue;
    const { inner, end } = divContent(tokens, i);
    readSection(inner, baseUrl, posts);
    i = end;
  }
  return [...posts.entries()]
    .sort(([idA, a], [idB, b]) => b.publishedOn.localeCompare(a.publishedOn) || idB - idA)
    .slice(0, MAX_POSTS)
    .map(([, post]) => post);
}
