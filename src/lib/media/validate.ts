/**
 * Pure media validators (spec 005 §6: R2, R3, R5, R6). Server only.
 * No database, network or R2: DNS answers and HTTP `Location` values are passed in by the caller.
 */
import { isIPv4, isIPv6 } from "node:net";
import { safeHttpsUrl } from "../content/format";

export const MAX_REDIRECTS = 3;
const MEGA_BLOG_HOST = "www.megatravel.pe";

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

/** EBML variable-size integer at `pos`: its byte length and value (`marker` keeps the length bit, as in IDs). */
function vint(bytes: Uint8Array, pos: number, marker: boolean): { length: number; value: number } | null {
  const first = bytes[pos];
  if (first === undefined || first === 0) return null;
  const length = Math.clz32(first) - 23;
  if (length > 8 || pos + length > bytes.length) return null;
  let value = marker ? first : first & (0xff >> length);
  for (let i = 1; i < length; i += 1) value = value * 256 + bytes[pos + i];
  return { length, value };
}

/** DocType ("webm", "matroska"…) of the EBML header at offset 0, or null. */
function ebmlDocType(bytes: Uint8Array): string | null {
  if (!startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return null;
  const header = vint(bytes, 4, false);
  if (!header) return null;
  const end = Math.min(bytes.length, 4 + header.length + header.value);
  for (let pos = 4 + header.length; pos < end; ) {
    const id = vint(bytes, pos, true);
    const size = id && vint(bytes, pos + id.length, false);
    if (!id || !size) return null;
    pos += id.length + size.length;
    if (id.value === 0x4282) return pos + size.value <= end ? String.fromCharCode(...bytes.subarray(pos, pos + size.value)) : null;
    pos += size.value;
  }
  return null;
}

/** ISO BMFF brands that make a file `video/mp4`; QuickTime ("qt  ") and HEIF/AVIF images are not. */
const MP4_BRANDS = new Set(["isom", "iso2", "iso3", "iso4", "iso5", "iso6", "iso8", "iso9", "mp41", "mp42", "avc1", "dash"]);
const NOT_MP4_MAJOR = new Set(["qt  ", "avif", "avis", "heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"]);

/** True when the `ftyp` box has a non-QuickTime, non-image major brand and an MP4 brand (major or compatible). */
function isMp4(bytes: Uint8Array): boolean {
  const major = ftypBrand(bytes);
  if (major === null || NOT_MP4_MAJOR.has(major)) return false;
  const boxEnd = Math.min(bytes.length, ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0);
  const brands = [major];
  for (let pos = 16; pos + 4 <= boxEnd; pos += 4) brands.push(String.fromCharCode(...bytes.subarray(pos, pos + 4)));
  return brands.some((brand) => MP4_BRANDS.has(brand));
}

/** R3: MP4 (ISO BMFF with an MP4 brand) or WebM (EBML DocType "webm") from the first bytes; Matroska and QuickTime → null. */
export function sniffVideo(bytes: Uint8Array): VideoMime | null {
  if (ebmlDocType(bytes) === "webm") return "video/webm";
  return isMp4(bytes) ? "video/mp4" : null;
}

const KEY_SEGMENT = /^[a-z0-9][a-z0-9_.-]{0,127}$/;
const UUID_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|mp4|webm)$/;
const UUID_KEY = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const DOWNLOAD_PATH = new RegExp(`^descargables/${UUID_KEY}/${UUID_KEY}\\.(docx|pdf)$`);

/** R8: relative, normalised R2 key ("develop/programas/x.webp"); no scheme, leading slash, "..", "\" or empty segment. */
export function isSafeObjectKey(key: string): boolean {
  if (key.length > 512) return false;
  const segments = key.split("/");
  if (segments[1] === "descargables" && !DOWNLOAD_PATH.test(segments.slice(1).join("/"))) return false;
  return segments.length >= 2 && segments.every((segment) => KEY_SEGMENT.test(segment) && !segment.includes(".."));
}

export const DOWNLOAD_MAX_BYTES = 20 * 1024 * 1024;
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** A DOCX is a ZIP containing the Word document entry. Inspect only the central directory. */
function isDocx(bytes: Buffer): boolean {
  if (bytes.length < 22 || bytes.readUInt32LE() !== 0x04034b50) return false;
  for (let end = bytes.length - 22; end >= Math.max(0, bytes.length - 22 - 65_535); end -= 1) {
    if (bytes.readUInt32LE(end) !== 0x06054b50 || end + 22 + bytes.readUInt16LE(end + 20) !== bytes.length) continue;
    const entries = bytes.readUInt16LE(end + 10);
    const size = bytes.readUInt32LE(end + 12);
    let entry = bytes.readUInt32LE(end + 16);
    if (bytes.readUInt32LE(end + 4) !== 0 || bytes.readUInt16LE(end + 8) !== entries || entry + size !== end) return false;
    let found = false;
    for (let index = 0; index < entries; index += 1) {
      if (entry + 46 > end || bytes.readUInt32LE(entry) !== 0x02014b50) return false;
      const nameEnd = entry + 46 + bytes.readUInt16LE(entry + 28);
      const next = nameEnd + bytes.readUInt16LE(entry + 30) + bytes.readUInt16LE(entry + 32);
      if (next > end) return false;
      if (bytes.toString("utf8", entry + 46, nameEnd) === "word/document.xml") found = true;
      entry = next;
    }
    return found && entry === end;
  }
  return false;
}

export function sniffDownload(kind: "word" | "pdf" | "conditions", bytes: Buffer, originalName: string) {
  if (kind === "word" && /\.docx$/i.test(originalName) && isDocx(bytes)) return { extension: "docx", mimeType: DOCX_MIME };
  if (kind !== "word" && bytes.subarray(0, 1024).includes("%PDF-")) return { extension: "pdf", mimeType: "application/pdf" };
  return null;
}

/** R2/R3: the immutable `{env}/{folder}/{uuid}.{ext}` key of a library upload. */
export function isFolderObjectKey(key: string, env: string, folder: string): boolean {
  const [keyEnv, keyFolder, file, ...rest] = key.split("/");
  return isSafeObjectKey(key) && rest.length === 0 && keyEnv === env && keyFolder === folder && UUID_FILE.test(file ?? "");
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

/** RIR blocks of https://www.iana.org/assignments/ipv6-unicast-address-assignments (updated 2025-10-10), as [first 32 bits, prefix]. */
const GLOBAL_V6: readonly [number, number][] = [
  [0x20010200, 23], [0x20010400, 23], [0x20010600, 23], [0x20010800, 22], [0x20010c00, 23], [0x20010e00, 23],
  [0x20011200, 23], [0x20011400, 22], [0x20011800, 23], [0x20011a00, 23], [0x20011c00, 22], [0x20012000, 19],
  [0x20014000, 23], [0x20014200, 23], [0x20014400, 23], [0x20014600, 23], [0x20014800, 23], [0x20014a00, 23],
  [0x20014c00, 23], [0x20015000, 20], [0x20018000, 19], [0x2001a000, 20], [0x2001b000, 20], [0x20030000, 18],
  [0x24000000, 12], [0x24100000, 12], [0x26000000, 12], [0x26100000, 23], [0x26200000, 23], [0x26300000, 12],
  [0x28000000, 12], [0x2a000000, 12], [0x2a100000, 12], [0x2c000000, 12],
];

/**
 * R6 anti-SSRF: true only for a public unicast IPv4/IPv6 (IANA special-purpose registries, fail-closed).
 * IPv6 must sit in a block IANA allocated to an RIR (`GLOBAL_V6`), which leaves out reserved 2d00::/8–3fff::/16,
 * 2001::/23 (IETF assignments) and 3fff::/20, and outside 2001:db8::/32 (documentation);
 * mapped, NAT64 64:ff9b::/96 and 6to4 follow their embedded IPv4.
 */
export function isPublicIp(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, "");
  if (isIPv4(bare)) return isPublicV4(bare.split(".").reduce((acc, octet) => acc * 256 + Number(octet), 0));
  if (!isIPv6(bare) || bare.includes("%")) return false;
  const g = ipv6Groups(bare);
  if (!g) return false;
  const embeddedV4 = g[6] * 0x10000 + g[7];
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return isPublicV4(embeddedV4); // ::ffff:a.b.c.d
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return isPublicV4(embeddedV4); // NAT64
  if (g[0] === 0x2002) return isPublicV4(g[1] * 0x10000 + g[2]); // 6to4
  if (g[0] === 0x2001 && g[1] === 0x0db8) return false; // 2001:db8::/32 inside APNIC 2001:c00::/23
  const top = g[0] * 0x10000 + g[1];
  return GLOBAL_V6.some(([base, bits]) => top >>> (32 - bits) === base >>> (32 - bits));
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
