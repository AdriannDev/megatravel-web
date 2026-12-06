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

let r2: { client: S3Client; bucket: string } | null = null;

function connection() {
  if (r2) return r2;
  const endpoint = httpsBase(process.env.R2_ENDPOINT);
  if (!endpoint) throw new Error("R2_ENDPOINT must be an HTTPS URL without credentials, query or fragment");
  const client = new S3Client({
    region: "auto",
    endpoint: endpoint.href,
    forcePathStyle: true,
    credentials: { accessKeyId: required("R2_ACCESS_KEY_ID"), secretAccessKey: required("R2_SECRET_ACCESS_KEY") },
    // R2 rejects the default CRC32 checksum headers on presigned PUTs from the browser.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  r2 = { client, bucket: required("R2_BUCKET") };
  return r2;
}

function assertKey(key: string) {
  if (!isSafeObjectKey(key)) throw new Error("Unsafe R2 object key");
}

/** R2: stores an immutable public object (`Cache-Control: immutable`). */
export async function putMediaObject(key: string, body: Uint8Array, contentType: string): Promise<void> {
  assertKey(key);
  const { client, bucket } = connection();
  const cacheControl = "public, max-age=31536000, immutable";
  const input = { Bucket: bucket, Key: key, Body: body, ContentType: contentType, ContentLength: body.byteLength };
  await client.send(new PutObjectCommand({ ...input, CacheControl: cacheControl }));
}

/** R3/R7: removes an object; R2 answers success when it no longer exists. */
export async function deleteMediaObject(key: string): Promise<void> {
  assertKey(key);
  const { client, bucket } = connection();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export type SniffedObject = { bytes: number; contentType: string | null; mime: VideoMime | null };

/** R3: `HeadObject` plus the first 64 bytes (`ftyp` MP4, EBML WebM); null when the object does not exist. */
export async function headAndSniffObject(key: string): Promise<SniffedObject | null> {
  assertKey(key);
  const { client, bucket } = connection();
  let head;
  try {
    head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  } catch (error) {
    if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404) return null;
    throw error;
  }
  const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key, Range: `bytes=0-${SNIFF_BYTES - 1}` }));
  const first = ((await object.Body?.transformToByteArray()) ?? new Uint8Array()).subarray(0, SNIFF_BYTES);
  return { bytes: head.ContentLength ?? 0, contentType: head.ContentType ?? null, mime: sniffVideo(first) };
}

/**
 * R3: presigned `PUT` (300 s) for `{env}/{folder}/{uuid}.{mp4|webm}`, with `Content-Type` and
 * `Content-Length` signed so R2 refuses any other type or size.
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
  const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType, ContentLength: contentLength });
  return getSignedUrl(client, command, {
    expiresIn: UPLOAD_TTL_SECONDS,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
}

/** R8: public URL of a relative, normalised key under `R2_PUBLIC_BASE_URL`; null for unsafe keys or no base. */
export function publicMediaUrl(key: string): string | null {
  const base = httpsBase(process.env.R2_PUBLIC_BASE_URL);
  if (!base || !isSafeObjectKey(key)) return null;
  return `${base.origin}${base.pathname.replace(/\/$/, "")}/${key}`;
}
