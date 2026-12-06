import { cookies } from "next/headers";
import { type Role, SESSION_COOKIE, redactDbErrors, validateSessionToken } from "../../../../../lib/auth/session";
import { type Action, PERMISSIONS } from "../../../../../lib/content/permissions";
import { IMAGE_MAX_BYTES, uploadImage } from "../../../../../lib/media/assets";

// Spec 005 R2 and R7 (api.md): session and role are checked before the body is read; nothing reaches R2 or the database otherwise.
const MAX_BODY = IMAGE_MAX_BYTES + 64 * 1024; // the file plus its multipart envelope

const fail = (status: number, code: string) => Response.json({ error: { code, details: [] } }, { status });
const can = (action: Action, role: Role) => (PERMISSIONS[action] as readonly Role[]).includes(role);
const field = (form: FormData, name: string) => form.get(name) ?? undefined;

/** The body up to MAX_BODY bytes, read before any parsing whatever Content-Length says; null (stream cancelled) beyond it. */
async function cappedBody(request: Request) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (const reader = request.body?.getReader(); reader; ) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.byteLength) > MAX_BODY) return reader.cancel().then(() => null);
    chunks.push(value);
  }
  return new Blob(chunks as BlobPart[]);
}

export async function POST(request: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (!session) return fail(401, "UNAUTHENTICATED");
  if (!can("media.write", session.role)) return fail(403, "FORBIDDEN");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return fail(413, "PAYLOAD_TOO_LARGE");
  const body = await cappedBody(request);
  if (!body) return fail(413, "PAYLOAD_TOO_LARGE");
  const headers = { "content-type": request.headers.get("content-type") ?? "" };
  const form = await new Response(body, { headers }).formData().catch(() => null);
  const file = form?.get("file");
  const folder = form?.get("folder");
  if (!form || !(file instanceof File) || typeof folder !== "string") return fail(400, "VALIDATION_ERROR");
  if (folder === "banners" && !can("banners.write", session.role)) return fail(403, "FORBIDDEN");
  if (file.size > IMAGE_MAX_BYTES) return fail(413, "PAYLOAD_TOO_LARGE");
  const meta = { title: field(form, "title"), alt: field(form, "alt"), tags: field(form, "tags") };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await redactDbErrors("uploadImage", () => uploadImage(bytes, folder, meta, session.userId));
  if ("error" in result) return result.error === "storage" ? fail(502, "STORAGE_ERROR") : fail(400, "VALIDATION_ERROR");
  return Response.json({ data: result }, { status: 201 });
}
