import { and, eq } from "drizzle-orm";
import { getDb } from "../../../../../db/client";
import { programs } from "../../../../../db/schema";
import { getAutomaticDocumentSource, getPublishedProgramJson } from "../../../../../lib/content/export";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import { parsePublicProgramCode } from "../../../../../lib/content/public-detail";
import { DocumentTooLarge, MAX_DOCUMENT_BYTES, MAX_PROJECTION_BYTES, projectProgramDocument } from "../../../../../lib/documents/program";
import { renderProgramDocument } from "../../../../../lib/documents/render";
import { getProgramMedia } from "../../../../../lib/media/program-media";
import { logServerError } from "../../../../../lib/log-server-error";

const REQUEST_MS = 5000;
const MAX_RENDERS = 2;
let activeRenders = 0;
class DeadlineExceeded extends Error {}

const formats = {
  word: { kind: "word", suffix: "descriptivo.docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  pdf: { kind: "pdf", suffix: "descriptivo.pdf", mime: "application/pdf" },
  condiciones: { kind: "conditions", suffix: "condiciones.pdf", mime: "application/pdf" },
} as const;

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const messages = {
  404: "Esta descarga automática ya no está disponible.",
  409: "El programa se actualizó durante la descarga. Reintenta para descargar la versión vigente.",
  422: "El documento supera el tamaño permitido para la descarga automática.",
  500: "Ocurrió un error al generar el documento.",
  503: "La descarga no está disponible temporalmente. Reintenta en unos segundos.",
};

async function getDocumentGalleryPhoto(code: number) {
  const [program] = await getDb().select({ id: programs.id }).from(programs)
    .where(and(eq(programs.mtpeCode, code), eq(programs.state, "publicado")));
  if (!program) return undefined;
  const { media } = await getProgramMedia(program.id);
  return media.gallery?.[0];
}

function downloadError(status: keyof typeof messages, backHref = "/", retryHref?: string) {
  const backLabel = backHref === "/" ? "Volver al catálogo" : "Volver al programa";
  const retry = retryHref && (status === 409 || status === 503) ? `<p><a href="${retryHref}">Reintentar descarga</a></p>` : "";
  return new Response(`<!doctype html>
<html lang="es-PE">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>No pudimos generar el documento</title>
<main>
  <h1>No pudimos generar el documento</h1>
  <p>${messages[status]}</p>
  ${retry}
  <p><a href="${backHref}">${backLabel}</a></p>
</main>
</html>`, {
    status,
    headers: {
      ...headers,
      "Content-Type": "text/html; charset=utf-8",
      ...(status === 503 ? { "Retry-After": String(REQUEST_MS / 1000) } : {}),
    },
  });
}

export async function GET(_request: Request, { params }: { params: Promise<{ codigo: string; tipo: string }> }) {
  const started = performance.now();
  const deadline = started + REQUEST_MS;
  const { codigo, tipo } = await params;
  const code = parsePublicProgramCode(codigo);
  const type = tipo === "word" || tipo === "pdf" || tipo === "condiciones" ? tipo : null;
  function finish(response: Response) {
    console.info("automatic_document", { format: type, status: response.status, durationMs: Math.round(performance.now() - started) });
    return response;
  }
  if (code === null || type === null) return finish(downloadError(404));

  const { kind, mime, suffix } = formats[type];
  const detailHref = `/programas/${code}`;
  const retryHref = `${detailHref}/descargables/${type}`;
  let backHref = "/";
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      reject(new DeadlineExceeded());
    }, Math.max(0, Math.ceil(deadline - performance.now())));
  });

  function checkDeadline() {
    if (timedOut || performance.now() >= deadline) throw new DeadlineExceeded();
  }

  async function unavailable(code: number) {
    backHref = "/";
    const published = await getPublishedProgramJson(code);
    checkDeadline();
    return downloadError(404, published?.departures.length ? detailHref : "/");
  }

  async function generate(code: number) {
    const source = await getAutomaticDocumentSource(code, kind);
    checkDeadline();
    if (!source) return unavailable(code);
    backHref = detailHref;
    if (activeRenders >= MAX_RENDERS) return downloadError(503, backHref, retryHref);

    const document = projectProgramDocument(source.program, kind);
    const projection = JSON.stringify(document);
    checkDeadline();
    if (Buffer.byteLength(projection, "utf8") > MAX_PROJECTION_BYTES) return downloadError(422, backHref);

    let output: Buffer;
    let photo: Awaited<ReturnType<typeof getDocumentGalleryPhoto>> | null;
    activeRenders++;
    try {
      photo = kind === "conditions" ? undefined : await getDocumentGalleryPhoto(code).catch((error) => logServerError("getDocumentGalleryPhoto", error, null));
      checkDeadline();
      output = await renderProgramDocument(document, kind, checkDeadline, photo ?? undefined);
    } finally {
      // The timeout can respond while the library still owns this render slot.
      activeRenders--;
    }
    checkDeadline();
    if (output.byteLength > MAX_DOCUMENT_BYTES) return downloadError(422, backHref);

    const latest = await getAutomaticDocumentSource(code, kind);
    checkDeadline();
    if (!latest) return unavailable(code);
    // Settings and departure eligibility can change without touching programs.version.
    const latestProjection = JSON.stringify(projectProgramDocument(latest.program, kind));
    checkDeadline();
    if (latestProjection !== projection) return downloadError(409, backHref, retryHref);
    if (kind !== "conditions" && photo !== null) {
      const latestPhoto = await getDocumentGalleryPhoto(code).catch(() => photo);
      checkDeadline();
      if (latestPhoto?.url !== photo?.url || latestPhoto?.alt !== photo?.alt) return downloadError(409, backHref, retryHref);
    }

    return new Response(new Uint8Array(output), {
      headers: {
        ...headers,
        "Content-Type": mime,
        "Content-Length": String(output.byteLength),
        "Content-Disposition": `attachment; filename="${formatMtpe(code)}-${suffix}"`,
      },
    });
  }

  try {
    return finish(await Promise.race([generate(code), timeout]));
  } catch (error) {
    const status = error instanceof DeadlineExceeded ? 503 : error instanceof DocumentTooLarge ? 422 : 500;
    return finish(downloadError(status, backHref, retryHref));
  } finally {
    clearTimeout(timer);
  }
}
