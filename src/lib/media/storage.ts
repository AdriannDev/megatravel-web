/**
 * Cloudflare R2 through its S3 API (spec 005 §6: R2, R3, R8). Server only.
 * Every setting comes from the R8 environment variables; there is no bucket URL in code.
 */
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { type VideoMime, isFolderObjectKey, isSafeObjectKey, sniffVideo } from "./validate";

export const VIDEO_MAX_BYTES = 104_857_600;
const UPLOAD_TTL_SECONDS = 300;
const SNIFF_BYTES = 64;
const R2_TIMEOUT_MS = 10_000;
const VIDEO_EXTENSIONS: Record<VideoMime, string> = { "video/mp4": "mp4", "video/webm": "webm" };

/** HTTPS base URL without credentials, query or fragment, or null. */
function httpsBase(value: string | undefined): URL | null {
  const url = value?.trim() ? URL.parse(value.trim()) : null;
  return url && url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash ? url : null;
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

const R2_ENDPOINT_PATTERN = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.r2\.cloudflarestorage\.com\/?$/;

export function createR2Connection(names: { bucket: string; accessKeyId: string; secretAccessKey: string }) {
  // Same rule as ops/media-backup/backup-media.sh, on the raw value (URL parsing would normalize `/bucket/..` away):
  // with forcePathStyle a path or bucket here is duplicated in every key.
  const endpoint = process.env.R2_ENDPOINT?.trim() ?? "";
  if (!R2_ENDPOINT_PATTERN.test(endpoint)) {
    throw new Error("R2_ENDPOINT must be the HTTPS account endpoint (*.r2.cloudflarestorage.com) without path, bucket, credentials, query or fragment");
  }
  const credentials = { accessKeyId: required(names.accessKeyId), secretAccessKey: required(names.secretAccessKey) };
  const bucket = required(names.bucket);
  const client = new S3Client({
    region: "auto",
    endpoint: new URL(endpoint).href,
    forcePathStyle: true,
    credentials,
    // R2 rejects the default CRC32 checksum headers on presigned PUTs from the browser.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket };
}

let r2: ReturnType<typeof createR2Connection> | null = null;

function connection() {
  return r2 ??= createR2Connection({ bucket: "R2_BUCKET", accessKeyId: "R2_ACCESS_KEY_ID", secretAccessKey: "R2_SECRET_ACCESS_KEY" });
}

function assertKey(key: string) {
  if (!isSafeObjectKey(key)) throw new Error("Unsafe R2 object key");
}

/** R2: stores an immutable public object (`Cache-Control: immutable`). */
export async function putMediaObject(key: string, body: Uint8Array, contentType: string, contentDisposition?: string): Promise<void> {
  assertKey(key);
  const { client, bucket } = connection();
  const input = { Bucket: bucket, Key: key, Body: body, ContentType: contentType, ContentLength: body.byteLength };
  await client.send(new PutObjectCommand({ ...input, ContentDisposition: contentDisposition, CacheControl: "public, max-age=31536000, immutable" }));
}

/**
 * R3/R7: runs an R2 call with an abort signal and gives up after 10 s, even if the call ignores the signal.
 * The SDK's own retries happen inside that window.
 */
export async function boundedR2<T>(call: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = Object.assign(new Error("R2 call timed out"), { name: "TimeoutError" });
      controller.abort(error);
      reject(error);
    }, R2_TIMEOUT_MS);
  });
  try {
    return await Promise.race([call(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** R3/R7: removes an object; R2 answers success when it no longer exists. */
export async function deleteMediaObject(key: string, abortSignal?: AbortSignal): Promise<void> {
  assertKey(key);
  const { client, bucket } = connection();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), { abortSignal });
}

export type SniffedObject = { bytes: number; contentType: string | null; mime: VideoMime | null };

/** R3: `HeadObject` plus the first 64 bytes (`ftyp` MP4, EBML WebM); null when the object does not exist (404 on HEAD or GET). */
export async function headAndSniffObject(key: string, abortSignal?: AbortSignal): Promise<SniffedObject | null> {
  assertKey(key);
  const { client, bucket } = connection();
  let head;
  let object;
  try {
    head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }), { abortSignal });
    object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key, Range: `bytes=0-${SNIFF_BYTES - 1}` }), { abortSignal });
  } catch (error) {
    const missing = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (missing.$metadata?.httpStatusCode === 404 || missing.name === "NoSuchKey") return null;
    throw error;
  }
  const first = ((await object.Body?.transformToByteArray()) ?? new Uint8Array()).subarray(0, SNIFF_BYTES);
  return { bytes: head.ContentLength ?? 0, contentType: head.ContentType ?? null, mime: sniffVideo(first) };
}

/**
 * R3: presigned `PUT` (300 s) for `{env}/{folder}/{uuid}.{mp4|webm}`, with `Content-Type`, `Content-Length`
 * and `If-None-Match: *` signed so R2 refuses any other type or size and never overwrites a verified object.
 */
export function createVideoUploadUrl(key: string, contentType: VideoMime, contentLength: number): Promise<string> {
  const [env = "", folder = ""] = key.split("/");
  if (!isFolderObjectKey(key, env, folder) || !key.endsWith(`.${VIDEO_EXTENSIONS[contentType]}`)) {
    throw new Error("Video key must be {env}/{folder}/{uuid}.{mp4|webm} matching its type");
  }
  if (!Number.isInteger(contentLength) || contentLength < 1 || contentLength > VIDEO_MAX_BYTES) {
    throw new Error("Video size out of range");
  }
  const { client, bucket } = connection();
  const input = { Bucket: bucket, Key: key, ContentType: contentType, ContentLength: contentLength, IfNoneMatch: "*" };
  const signableHeaders = new Set(["content-type", "content-length", "if-none-match"]);
  return getSignedUrl(client, new PutObjectCommand(input), { expiresIn: UPLOAD_TTL_SECONDS, signableHeaders });
}

/** R8: public URL of a relative, normalised key under `R2_PUBLIC_BASE_URL`; null for unsafe keys or no base. */
export function publicMediaUrl(key: string): string | null {
  const base = httpsBase(process.env.R2_PUBLIC_BASE_URL);
  if (!base || !isSafeObjectKey(key)) return null;
  return `${base.origin}${base.pathname.replace(/\/$/, "")}/${key}`;
}
