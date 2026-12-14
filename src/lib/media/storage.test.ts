import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { VIDEO_MAX_BYTES, boundedR2, createVideoUploadUrl, deleteMediaObject, headAndSniffObject, publicMediaUrl, putMediaObject } from "./storage";

const KEY = "develop/programas/0f8fad5b-d9cb-469f-a165-70867728950e.mp4";
const send = vi.spyOn(S3Client.prototype, "send");

beforeEach(() => {
  vi.stubEnv("R2_ENDPOINT", "https://account.r2.cloudflarestorage.com");
  vi.stubEnv("R2_BUCKET", "media-test");
  vi.stubEnv("R2_ACCESS_KEY_ID", "test-access-key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "test-secret-key");
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.example.com/");
  send.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

const sent = (index = 0) => send.mock.calls[index][0] as unknown as { input: Record<string, unknown> };

test("R2: putMediaObject stores an immutable object in the configured bucket", async () => {
  send.mockResolvedValue({} as never);
  const body = new Uint8Array([1, 2, 3]);

  await putMediaObject("develop/banners/0f8fad5b-d9cb-469f-a165-70867728950e.webp", body, "image/webp");

  expect(sent()).toBeInstanceOf(PutObjectCommand);
  expect(sent().input).toMatchObject({
    Bucket: "media-test",
    Key: "develop/banners/0f8fad5b-d9cb-469f-a165-70867728950e.webp",
    ContentType: "image/webp",
    ContentLength: 3,
    CacheControl: "public, max-age=31536000, immutable",
  });
});

test("010 D4: downloads use their own key prefix and carry an attachment header", async () => {
  send.mockResolvedValue({} as never);
  const key = "develop/descargables/0f8fad5b-d9cb-469f-a165-70867728950e/0f8fad5b-d9cb-469f-a165-70867728950e.pdf";
  await putMediaObject(key, new Uint8Array([1]), "application/pdf", 'attachment; filename="Viaje.pdf"');
  expect(sent().input).toMatchObject({ Key: key, ContentDisposition: 'attachment; filename="Viaje.pdf"' });
  await expect(putMediaObject(key.replace("descargables/0f8fad5b-d9cb-469f-a165-70867728950e", "descargables/otro"),
    new Uint8Array([1]), "application/pdf")).rejects.toThrow("Unsafe");
});

test.each(["../programas/x.webp", "/develop/x.webp", "https://evil.example/x.webp", "develop//x.webp"])(
  "R8: unsafe key %s never reaches R2",
  async (key) => {
    await expect(putMediaObject(key, new Uint8Array([1]), "image/webp")).rejects.toThrow("Unsafe");
    await expect(deleteMediaObject(key)).rejects.toThrow("Unsafe");
    await expect(headAndSniffObject(key)).rejects.toThrow("Unsafe");
    expect(send).not.toHaveBeenCalled();
  },
);

test("R3: deleteMediaObject deletes the key", async () => {
  send.mockResolvedValue({} as never);

  await deleteMediaObject(KEY);

  expect(sent()).toBeInstanceOf(DeleteObjectCommand);
  expect(sent().input).toEqual({ Bucket: "media-test", Key: KEY });
});

test("R3/R7: R2 calls carry the abort signal and boundedR2 gives up after 10 s even if the call never settles", async () => {
  send.mockResolvedValueOnce({} as never);
  send.mockResolvedValueOnce({ ContentLength: 9, ContentType: "video/mp4" } as never);
  send.mockResolvedValueOnce({ Body: body(MP4) } as never);
  const signal = new AbortController().signal;
  await deleteMediaObject(KEY, signal);
  await headAndSniffObject(KEY, signal);
  expect(send.mock.calls.map(([, options]) => options)).toEqual([0, 1, 2].map(() => ({ abortSignal: signal })));
  vi.useFakeTimers();
  try {
    let aborted: AbortSignal | undefined;
    const pending = boundedR2((given) => { aborted = given; return new Promise(() => {}); });
    const outcome = expect(pending).rejects.toMatchObject({ name: "TimeoutError" });
    await vi.advanceTimersByTimeAsync(10_000);
    await outcome;
    expect(aborted?.aborted).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

const body = (bytes: number[]) => ({ transformToByteArray: async () => new Uint8Array(bytes) });
const MP4 = [0, 0, 0, 0x18, ...Buffer.from("ftypisom"), 0, 0, 2, 0, ...Buffer.from("isommp41")];

test("R3: headAndSniffObject reads the size, type and first 64 bytes", async () => {
  send.mockResolvedValueOnce({ ContentLength: 5_000, ContentType: "video/mp4" } as never);
  send.mockResolvedValueOnce({ Body: body(MP4) } as never);

  expect(await headAndSniffObject(KEY)).toEqual({ bytes: 5_000, contentType: "video/mp4", mime: "video/mp4" });
  expect(sent(0)).toBeInstanceOf(HeadObjectCommand);
  expect(sent(1)).toBeInstanceOf(GetObjectCommand);
  expect(sent(1).input).toMatchObject({ Key: KEY, Range: "bytes=0-63" });
});

test("R3: a forged header sniffs as null and a missing object returns null", async () => {
  send.mockResolvedValueOnce({ ContentLength: 10, ContentType: "video/mp4" } as never);
  send.mockResolvedValueOnce({ Body: body([...Buffer.from("<html>not a video</html>")]) } as never);
  expect(await headAndSniffObject(KEY)).toEqual({ bytes: 10, contentType: "video/mp4", mime: null });

  send.mockRejectedValueOnce(Object.assign(new Error("NotFound"), { $metadata: { httpStatusCode: 404 } }));
  expect(await headAndSniffObject(KEY)).toBeNull();

  send.mockRejectedValueOnce(Object.assign(new Error("AccessDenied"), { $metadata: { httpStatusCode: 403 } }));
  await expect(headAndSniffObject(KEY)).rejects.toThrow("AccessDenied");
});

test("R3: an object deleted between HEAD and GET (404 or NoSuchKey) returns null", async () => {
  send.mockResolvedValueOnce({ ContentLength: 5_000, ContentType: "video/mp4" } as never);
  send.mockRejectedValueOnce(Object.assign(new Error("NotFound"), { $metadata: { httpStatusCode: 404 } }));
  expect(await headAndSniffObject(KEY)).toBeNull();
  send.mockResolvedValueOnce({ ContentLength: 5_000, ContentType: "video/mp4" } as never);
  send.mockRejectedValueOnce(Object.assign(new Error("The specified key does not exist."), { name: "NoSuchKey" }));
  expect(await headAndSniffObject(KEY)).toBeNull();
  send.mockResolvedValueOnce({ ContentLength: 5_000, ContentType: "video/mp4" } as never);
  send.mockRejectedValueOnce(Object.assign(new Error("AccessDenied"), { $metadata: { httpStatusCode: 403 } }));
  await expect(headAndSniffObject(KEY)).rejects.toThrow("AccessDenied");
});

test("R3: the presigned PUT lasts 300 s against R2_ENDPOINT and signs type, size and create-only", async () => {
  const url = new URL(await createVideoUploadUrl(KEY, "video/mp4", 1_234));

  expect(url.origin).toBe("https://account.r2.cloudflarestorage.com");
  expect(url.pathname).toBe(`/media-test/${KEY}`);
  expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
  expect(url.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
    expect.arrayContaining(["content-length", "content-type", "host", "if-none-match"]),
  );
  expect(url.searchParams.has("x-amz-checksum-crc32")).toBe(false);
  expect(url.href).not.toContain("test-secret-key");
  expect(send).not.toHaveBeenCalled();
  await expect(createVideoUploadUrl(KEY.replace(".mp4", ".webm"), "video/webm", VIDEO_MAX_BYTES)).resolves.toContain(".webm?");
});

test.each([
  ["develop/programas/not-a-uuid.mp4", "video/mp4", 10],
  ["develop/programas/0f8fad5b-d9cb-469f-a165-70867728950e.webm", "video/mp4", 10],
  ["develop/programas/0f8fad5b-d9cb-469f-a165-70867728950e.webp", "video/mp4", 10],
  ["../programas/0f8fad5b-d9cb-469f-a165-70867728950e.mp4", "video/mp4", 10],
  [KEY, "video/mp4", 0],
  [KEY, "video/mp4", VIDEO_MAX_BYTES + 1],
  [KEY, "video/mp4", 1.5],
] as const)("R3: no upload URL for %s (%s, %d bytes)", async (key, type, size) => {
  expect(() => createVideoUploadUrl(key, type, size)).toThrow();
});

test.each([
  "https://account.r2.cloudflarestorage.com/media-test",
  "https://account.r2.cloudflarestorage.com/media-test/",
  "http://account.r2.cloudflarestorage.com",
  "https://account.r2.cloudflarestorage.com:8443",
  "https://account.s3.example.com",
  "https://user:pass@account.r2.cloudflarestorage.com",
  "https://account.r2.cloudflarestorage.com/?x=1",
  "https://account.r2.cloudflarestorage.com/#x",
  "https://account.r2.cloudflarestorage.com/media-test/..",
  "https://account.r2.cloudflarestorage.com/./",
  "https://account.r2.cloudflarestorage.com//",
  "https://Account.R2.cloudflarestorage.com",
  "https://account.r2.cloudflarestorage.com/media-test%2F",
  "https://account.r2.cloudflarestorage.com%2Fmedia-test",
])("R8: R2_ENDPOINT %s is a configuration error", async (endpoint) => {
  vi.resetModules();
  vi.stubEnv("R2_ENDPOINT", endpoint);
  const fresh = await import("./storage");
  expect(() => fresh.createVideoUploadUrl(KEY, "video/mp4", 10)).toThrow("without path, bucket");
});

test.each(["https://account.r2.cloudflarestorage.com", "https://account.r2.cloudflarestorage.com/"])(
  "R8: R2_ENDPOINT %s keeps the bucket once in the path",
  async (endpoint) => {
    vi.resetModules();
    vi.stubEnv("R2_ENDPOINT", endpoint);
    const fresh = await import("./storage");
    expect(new URL(await fresh.createVideoUploadUrl(KEY, "video/mp4", 10)).pathname).toBe(`/media-test/${KEY}`);
  },
);

test("R8: publicMediaUrl joins safe keys to R2_PUBLIC_BASE_URL", () => {
  expect(publicMediaUrl("develop/programas/a.webp")).toBe("https://media.example.com/develop/programas/a.webp");

  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://cdn.example.com/medios");
  expect(publicMediaUrl("develop/programas/a.webp")).toBe("https://cdn.example.com/medios/develop/programas/a.webp");
});

test.each(["../x.webp", "develop/../x.webp", "/develop/x.webp", "//evil.example/x.webp", "https://evil.example/x.webp", "javascript:alert(1)", "develop\\x.webp", ""])(
  "R8: publicMediaUrl rejects %s",
  (key) => {
    expect(publicMediaUrl(key)).toBeNull();
  },
);

test.each(["", "http://media.example.com", "https://user:pass@media.example.com", "https://media.example.com/?a=1"])(
  "R8: publicMediaUrl returns null with base %s",
  (base) => {
    vi.stubEnv("R2_PUBLIC_BASE_URL", base);
    expect(publicMediaUrl("develop/programas/a.webp")).toBeNull();
  },
);
