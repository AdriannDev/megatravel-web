/**
 * Web optimisation of library images (spec 005 §6: R2). Server only.
 */
import { createHash } from "node:crypto";
import sharp from "sharp";
import { FOLDER_PROFILES, type MediaFolder } from "./rules";
import { sniffImage } from "./validate";

const MAX_INPUT_PIXELS = 40_000_000;
const WEBP_MAX_SIDE = 16_383;

export type OptimizedImage = { data: Buffer; width: number; height: number; bytes: number; sha256: string };

/**
 * R2: JPEG, PNG, WebP or AVIF (by magic bytes) up to 40 MP → auto-rotated WebP without EXIF/GPS,
 * shrunk, keeping its ratio, to the folder's width (1600 px in `banners`, uncropped since spec 013 D2(a)) and WebP's 16 383 px height.
 * A folder `crop` profile, if any, is cut with `fit: "cover"`.
 * Null for any other or broken input.
 */
export async function optimizeImage(input: Uint8Array, folder: MediaFolder): Promise<OptimizedImage | null> {
  if (!sniffImage(input)) return null;
  const { maxWidth, crop } = FOLDER_PROFILES[folder];
  try {
    const image = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();
    const resized = crop
      ? image.resize({ width: crop.width, height: crop.height, fit: "cover" })
      : image.resize({ width: maxWidth, height: WEBP_MAX_SIDE, fit: "inside", withoutEnlargement: true });
    // sharp drops all metadata (EXIF, GPS, XMP, ICC) unless asked to keep it.
    const { data, info } = await resized.webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height, bytes: data.byteLength, sha256: createHash("sha256").update(data).digest("hex") };
  } catch {
    return null;
  }
}
