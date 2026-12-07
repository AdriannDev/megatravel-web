import { crc32, deflateSync } from "node:zlib";
import sharp from "sharp";
import { expect, test } from "vitest";
import { optimizeImage } from "./optimize";

const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 200, g: 80, b: 40 } } });

/** Valid 1-bit grayscale PNG built by hand, so a > 40 MP header costs only a few KB. */
function bigPng(width: number, height: number): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([1, 0, 0, 0, 0], 8);
  const rows = Buffer.alloc((Math.ceil(width / 8) + 1) * height);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test.each([
  ["jpeg", () => photo(2400, 1600).jpeg().toBuffer()],
  ["png", () => photo(2400, 1600).png().toBuffer()],
  ["webp", () => photo(2400, 1600).webp().toBuffer()],
])("R2: %s → WebP shrunk to the folder width with its sha256", async (_, make) => {
  const result = await optimizeImage(await make(), "programas");

  expect(result).toMatchObject({ width: 1600, height: 1067 });
  expect(await sharp(result!.data).metadata()).toMatchObject({ format: "webp", width: 1600, height: 1067 });
  expect(result!.bytes).toBe(result!.data.byteLength);
  expect(result!.sha256).toMatch(/^[0-9a-f]{64}$/);
});

test.each([
  ["wide 21:9", 2520, 1080, 1600, 686],
  ["16:9", 3200, 1800, 1600, 900],
  ["square", 2000, 2000, 1600, 1600],
  ["portrait", 800, 1200, 800, 1200],
  ["small 900:640", 900, 640, 900, 640],
])("013 D2(a): %s banner keeps its ratio up to 1600 px, without crop", async (_, width, height, outWidth, outHeight) => {
  const result = await optimizeImage(await photo(width, height).png().toBuffer(), "banners");

  expect(result).toMatchObject({ width: outWidth, height: outHeight });
  expect(await sharp(result!.data).metadata()).toMatchObject({ format: "webp", width: outWidth, height: outHeight });
});

test("R2: small images are not enlarged and keep transparency", async () => {
  const logo = await sharp({ create: { width: 300, height: 120, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();

  const result = await optimizeImage(logo, "aerolineas");

  expect(result).toMatchObject({ width: 300, height: 120 });
  expect((await sharp(result!.data).metadata()).hasAlpha).toBe(true);
});

test("R2: EXIF and GPS are removed and the orientation is applied", async () => {
  const jpeg = await photo(400, 200)
    .withExif({ IFD0: { Copyright: "Megatravel test" }, IFD3: { GPSLatitudeRef: "S", GPSLatitude: "12/1 2/1 0/1" } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  expect(await sharp(jpeg).metadata()).toMatchObject({ orientation: 6, exif: expect.any(Buffer) });

  const result = await optimizeImage(jpeg, "programas");

  const meta = await sharp(result!.data).metadata();
  expect(meta.exif).toBeUndefined();
  expect(meta.orientation).toBeUndefined();
  expect(meta).toMatchObject({ width: 200, height: 400 });
  expect(result!.data.includes("Megatravel test")).toBe(false);
});

test("R2: SVG, unknown and broken inputs are rejected", async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
  const broken = Buffer.concat([(await photo(50, 50).png().toBuffer()).subarray(0, 40)]);

  expect(await optimizeImage(svg, "programas")).toBeNull();
  expect(await optimizeImage(Buffer.from("GIF89a"), "programas")).toBeNull();
  expect(await optimizeImage(broken, "programas")).toBeNull();
});

test("R2: images over 40 MP are rejected before decoding; tall ones fit WebP's 16 383 px", async () => {
  expect(await optimizeImage(bigPng(64, 64), "programas")).toMatchObject({ width: 64, height: 64 });
  expect(await optimizeImage(bigPng(100, 17_000), "programas")).toMatchObject({ width: 96, height: 16_383 });
  expect(await optimizeImage(bigPng(8000, 5001), "programas")).toBeNull();
});
