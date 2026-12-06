/**
 * Pure media validators (spec 005 §6: R2, R3, R5, R6). Server only.
 * No database, network or R2: DNS answers and HTTP `Location` values are passed in by the caller.
 */
import { isIPv4, isIPv6 } from "node:net";
import { safeHttpsUrl } from "../content/format";
import { MEDIA_FOLDERS, type MediaFolder } from "./rules";

export const MAX_REDIRECTS = 3;
export const MEGA_BLOG_HOST = "www.megatravel.pe";

export type ImageMime = "image/jpeg" | "image/png" | "image/webp" | "image/avif";
export type VideoMime = "video/mp4" | "video/webm";

const startsWith = (bytes: Uint8Array, signature: readonly number[], offset = 0) =>
  bytes.length >= offset + signature.length && signature.every((byte, i) => bytes[offset + i] === byte);
const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));
/** ISO BMFF major brand ("ftyp" box at offset 4), or null. */
const ftypBrand = (bytes: Uint8Array) =>
  startsWith(bytes, ascii("ftyp"), 4) && bytes.length >= 12 ? String.fromCharCode(...bytes.subarray(8, 12)) : null;

/** R2: real image type from magic bytes; never trusts Content-Type or extension (SVG and the rest → null). */
export function sniffImage(bytes: Uint8Array): ImageMime | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return "image/webp";
  const brand = ftypBrand(bytes);
  return brand === "avif" || brand === "avis" ? "image/avif" : null;
}

/** R3: MP4 ("ftyp" at offset 4, not an image brand) or WebM (EBML header) from the first bytes. */
export function sniffVideo(bytes: Uint8Array): VideoMime | null {
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return "video/webm";
  const brand = ftypBrand(bytes);
  return brand !== null && sniffImage(bytes) === null ? "video/mp4" : null;
}

const KEY_SEGMENT = /^[a-z0-9][a-z0-9_.-]{0,127}$/;
const UUID_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|mp4|webm)$/;

/** R8: relative, normalised R2 key ("develop/programas/x.webp"); no scheme, leading slash, "..", "\" or empty segment. */
export function isSafeObjectKey(key: string): boolean {
  if (key.length > 512) return false;
  const segments = key.split("/");
  return segments.length >= 2 && segments.every((segment) => KEY_SEGMENT.test(segment) && !segment.includes(".."));
}

/** R2/R3: the immutable `{env}/{folder}/{uuid}.{ext}` key of a library upload. */
export function isFolderObjectKey(key: string, env: string, folder: MediaFolder): boolean {
  const [keyEnv, keyFolder, file, ...rest] = key.split("/");
  return isSafeObjectKey(key) && rest.length === 0 && keyEnv === env && keyFolder === folder && UUID_FILE.test(file ?? "");
}

export function isMediaFolder(value: string): value is MediaFolder {
  return (MEDIA_FOLDERS as readonly string[]).includes(value);
}

/** R5: banner link, `https://` without credentials or a site-relative path "/..." (never "//" or "/\"). */
export function safeLinkUrl(value: string | null | undefined): string | null {
  if (!value || /[\s\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.startsWith("/")) return /^\/[/\\]/.test(value) ? null : value;
  return safeHttpsUrl(value);
}

/** IPv6 text → 8 groups of 16 bits (accepts "::" and a trailing dotted IPv4), or null. */
function ipv6Groups(address: string): number[] | null {
  let text = address.toLowerCase();
  const dotted = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(text);
  if (dotted) {
    if (!isIPv4(dotted[2])) return null;
    const [a, b, c, d] = dotted[2].split(".").map(Number);
    text = `${dotted[1]}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const parse = (part: string) => (part === "" ? [] : part.split(":").map((group) => parseInt(group, 16)));
  const head = parse(halves[0]);
  const tail = halves.length === 2 ? parse(halves[1]) : [];
  const fill = 8 - head.length - tail.length;
  if (halves.length === 1 ? fill !== 0 : fill < 1) return null;
  return [...head, ...Array<number>(fill).fill(0), ...tail];
}

const BLOCKED_V4: readonly [number, number][] = [
  [0x00000000, 8], [0x0a000000, 8], [0x64400000, 10], [0x7f000000, 8], [0xa9fe0000, 16], [0xac100000, 12],
  [0xc0000000, 24], [0xc0000200, 24], [0xc0586300, 24], [0xc0a80000, 16], [0xc6120000, 15], [0xc6336400, 24],
  [0xcb007100, 24], [0xe0000000, 4], [0xf0000000, 4],
];

function isPublicV4(value: number): boolean {
  return BLOCKED_V4.every(([base, bits]) => (value >>> (32 - bits)) !== (base >>> (32 - bits)));
}

/** R6 anti-SSRF: true only for a public unicast IPv4/IPv6 (rejects private, loopback, link-local, metadata, CGNAT, reserved). */
export function isPublicIp(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, "");
  if (isIPv4(bare)) return isPublicV4(bare.split(".").reduce((acc, octet) => acc * 256 + Number(octet), 0));
  if (!isIPv6(bare) || bare.includes("%")) return false;
  const g = ipv6Groups(bare);
  if (!g) return false;
  const embeddedV4 = g[6] * 0x10000 + g[7];
  const zeroPrefix = (count: number) => g.slice(0, count).every((group) => group === 0);
  if (zeroPrefix(5) && g[5] === 0xffff) return isPublicV4(embeddedV4); // ::ffff:a.b.c.d
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return isPublicV4(embeddedV4); // NAT64
  if (g[0] === 0x2002) return isPublicV4(g[1] * 0x10000 + g[2]); // 6to4
  if (zeroPrefix(6)) return false; // ::, ::1 and IPv4-compatible
  if ((g[0] & 0xfe00) === 0xfc00 || (g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xffc0) === 0xfec0) return false;
  if ((g[0] & 0xff00) === 0xff00 || (g[0] === 0x2001 && (g[1] === 0x0db8 || g[1] === 0))) return false;
  return !(g[0] === 0x100 && g.slice(1, 4).every((x) => x === 0)); // discard 100::/64
}

/**
 * R6: an HTTPS URL that is safe to request: no credentials or custom port, no "localhost",
 * an IP literal only when public, and exactly `fixedHost` when given. DNS answers are checked with `isPublicIp`.
 */
export function safeFetchUrl(value: string | URL, fixedHost?: string): URL | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  if (fixedHost !== undefined && host !== fixedHost) return null;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".")) return null;
  const literal = host.replace(/^\[|\]$/g, "");
  if ((isIPv4(literal) || isIPv6(literal)) && !isPublicIp(literal)) return null;
  return url;
}

/** R6: `MEGA_BLOG_URL` is HTTPS on the fixed host `www.megatravel.pe`, without credentials or port. */
export function parseMegaBlogUrl(value: string | undefined): URL | null {
  return value ? safeFetchUrl(value, MEGA_BLOG_HOST) : null;
}

/**
 * R6, `redirect: "manual"`: next URL for a 3xx `Location`, resolved against the current URL and revalidated
 * like the first request; null when missing, unsafe or past `MAX_REDIRECTS` (`hop` counts from 1).
 */
export function nextRedirectUrl(current: URL, location: string | null, hop: number, fixedHost?: string): URL | null {
  if (!location || hop > MAX_REDIRECTS) return null;
  try {
    return safeFetchUrl(new URL(location, current), fixedHost);
  } catch {
    return null;
  }
}
