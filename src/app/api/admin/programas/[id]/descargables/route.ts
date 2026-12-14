import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { SESSION_COOKIE, redactDbErrors, validateSessionToken } from "../../../../../../lib/auth/session";
import { PUBLIC_CATALOG_TAG } from "../../../../../../lib/content/cache";
import { can } from "../../../../../../lib/content/permissions";
import { isId, isVersion } from "../../../../../../lib/content/programs";
import { uploadProgramDownload } from "../../../../../../lib/media/downloads";
import { readMediaUpload } from "../../../../../../lib/media/picker";
import { DOWNLOAD_MAX_BYTES } from "../../../../../../lib/media/validate";

const failure = (status: number, code: string) => Response.json({ error: { code, details: [] } }, { status });

function isSameOriginUpload(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return site !== "same-site";
  if (origin === new URL(request.url).origin) return true;
  // Behind the HTTPS proxy, Next can construct the request URL from its internal address.
  const host = request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto");
  return host !== null && (protocol === "https" || protocol === "http") && origin === `${protocol}://${host}`;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (!session) return failure(401, "UNAUTHENTICATED");
  if (session.mustChangePassword || !can("program_media.write", session.role) || !isSameOriginUpload(request)) return failure(403, "FORBIDDEN");
  const { id: programId } = await params;
  if (!isId(programId)) return failure(400, "VALIDATION_ERROR");
  const upload = await readMediaUpload(request, DOWNLOAD_MAX_BYTES);
  if (upload.error === "too_large") return failure(413, "PAYLOAD_TOO_LARGE");
  if (upload.error) return failure(400, "VALIDATION_ERROR");
  const { form, file } = upload;
  const kind = form.get("kind");
  const rawVersion = form.get("version");
  const version = typeof rawVersion === "string" && /^\d{1,10}$/.test(rawVersion) ? Number(rawVersion) : null;
  if ((kind !== "word" && kind !== "pdf" && kind !== "conditions") || !isVersion(version)) return failure(400, "VALIDATION_ERROR");
  const result = await redactDbErrors("uploadProgramDownload", () => uploadProgramDownload({ programId, version, kind, file }, session.userId));
  if ("error" in result) {
    if (result.error === "storage") return failure(502, "STORAGE_ERROR");
    if (result.error === "conflict") return failure(409, "CONFLICT");
    return failure(400, "VALIDATION_ERROR");
  }
  revalidateTag(PUBLIC_CATALOG_TAG, { expire: 0 });
  return Response.json({ data: result }, { status: 201 });
}
