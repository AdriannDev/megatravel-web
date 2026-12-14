import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { SESSION_COOKIE, redactDbErrors, validateSessionToken } from "../../../../../lib/auth/session";
import { PUBLIC_CATALOG_TAG } from "../../../../../lib/content/cache";
import { commitCsvImport, previewCsvImport } from "../../../../../lib/content/import-csv";
import { can } from "../../../../../lib/content/permissions";
import { CSV_MAX_BYTES, parseCsv } from "../../../../../lib/imports/csv";
import { signCsvPreview, verifyCsvPreview } from "../../../../../lib/imports/csv-preview";
import { readMediaUpload } from "../../../../../lib/media/picker";

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const failure = (status: number, code: string, message: string) => json({ error: { code, message } }, status);

function isSameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site" || site === "same-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return site === "same-origin";
  const target = new URL(request.url);
  if (origin === target.origin) return true;

  // The HTTPS proxy can give Next an internal request URL.
  const host = request.headers.get("host");
  const scheme = request.headers.get("x-forwarded-proto");
  return Boolean(host) && (scheme === "https" || scheme === "http") && origin === scheme + "://" + host;
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const session = token ? await validateSessionToken(token) : null;
    if (!token || !session) return failure(401, "UNAUTHENTICATED", "Inicia sesión para importar el CSV.");
    const writes = { departures: can("departures.write", session.role), programs: can("programs.write", session.role) };
    const forbidden = () => failure(403, "FORBIDDEN", "Esta sesión o este origen no tiene permiso para importar el CSV.");
    if (session.mustChangePassword || (!writes.programs && !writes.departures) || !isSameOrigin(request)) return forbidden();

    const upload = await readMediaUpload(request, CSV_MAX_BYTES);
    if (upload.error === "too_large") return failure(413, "PAYLOAD_TOO_LARGE", "Elige un CSV de hasta 1 MiB.");
    if (upload.error) return failure(400, "VALIDATION_ERROR", "Adjunta el archivo CSV.");
    const { form, file } = upload;
    const dataset = form.get("dataset");
    const phase = form.get("phase");
    if ((dataset !== "departures" && dataset !== "programs") || (phase !== "preview" && phase !== "confirm")) {
      return failure(400, "VALIDATION_ERROR", "Indica el conjunto y la fase de la importación.");
    }
    if (!writes[dataset]) return forbidden();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const scope = { dataset, actor: session.userId, file: bytes } as const;
    const proof = form.get("proof");
    const fingerprint = phase === "confirm" && typeof proof === "string" ? verifyCsvPreview(token, scope, proof) : null;
    if (phase === "confirm" && !fingerprint) {
      return failure(409, "INVALID_PREVIEW", "Vuelve a previsualizar el CSV antes de aplicarlo.");
    }

    const csv = parseCsv(dataset, bytes);
    if ("error" in csv) return json(csv, csv.error.code === "PAYLOAD_TOO_LARGE" ? 413 : 400);
    if (!fingerprint) {
      const preview = await redactDbErrors("previewCsvImport", () => previewCsvImport(csv));
      const { rows, counts } = preview;
      const canConfirm = counts.error === 0 && counts.create + counts.update > 0;
      return json({ data: {
        dataset, rows, counts,
        proof: canConfirm ? signCsvPreview(token, scope, preview.fingerprint) : null,
        message: counts.error ? "Corrige el CSV y vuelve a previsualizar" : undefined,
      } });
    }

    const result = await redactDbErrors("commitCsvImport", () => commitCsvImport(csv, session.userId, fingerprint));
    if ("error" in result) {
      if (result.error === "conflict") return failure(409, "CONFLICT", "Los datos cambiaron. Vuelve a previsualizar el CSV.");
      return failure(400, "VALIDATION_ERROR", "Corrige el CSV y vuelve a previsualizar");
    }
    if (result.publicChanged) revalidateTag(PUBLIC_CATALOG_TAG, { expire: 0 });
    return json({ data: { dataset, rows: result.rows, counts: result.counts } });
  } catch {
    return failure(500, "IMPORT_FAILED", "No se pudo procesar la importación. Vuelve a previsualizar el CSV.");
  }
}
