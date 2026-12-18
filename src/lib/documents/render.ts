import { sniffImage } from "../media/validate";
import type { DocumentImage, DocumentKind, ProgramDocument } from "./program";

type GalleryPhoto = { url: string; alt: string };
const IMAGE_TIMEOUT_MS = 1500;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

async function downloadImage({ url, alt }: GalleryPhoto, signal: AbortSignal): Promise<DocumentImage | undefined> {
  const response = await fetch(url, { signal, redirect: "error" });
  if (!response.ok || !response.body || Number(response.headers.get("content-length")) > MAX_IMAGE_BYTES) return;

  const chunks: Uint8Array[] = [];
  let length = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      signal.throwIfAborted();
      length += value.byteLength;
      if (length > MAX_IMAGE_BYTES) return;
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const input = Buffer.concat(chunks, length);
  if (!sniffImage(input)) return;
  const { default: sharp } = await import("sharp");
  signal.throwIfAborted();
  const { data, info } = await sharp(input, { limitInputPixels: 40_000_000 })
    .autoOrient().resize({ width: 1200, height: 560, fit: "cover", withoutEnlargement: true })
    .jpeg({ quality: 75 }).timeout({ seconds: 1 }).toBuffer({ resolveWithObject: true });
  return { bytes: data, width: info.width, height: info.height, alt: alt.trim() || "Imagen principal del programa" };
}

async function prepareImage(photo: GalleryPhoto): Promise<DocumentImage | undefined> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(undefined);
    }, IMAGE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([downloadImage(photo, controller.signal), timeout]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

// Lazy loads keep the document libraries off the request path for missing or disabled resources.
export async function renderProgramDocument(
  document: ProgramDocument, kind: DocumentKind, checkDeadline: () => void, photo?: GalleryPhoto,
): Promise<Buffer> {
  const image = kind !== "conditions" && photo ? await prepareImage(photo) : undefined;
  checkDeadline();
  const render = kind === "word" ? (await import("./word")).renderWord : (await import("./pdf")).renderPdf;
  checkDeadline();
  return render(document, checkDeadline, image);
}
