import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { isSameOrigin } from "../../../../../lib/auth/same-origin";
import { SESSION_COOKIE, redactDbErrors, validateSessionToken } from "../../../../../lib/auth/session";
import { can } from "../../../../../lib/content/permissions";
import { isId, type ContentError } from "../../../../../lib/content/programs";
import { uploadAttachment } from "../../../../../lib/operations/attachments";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// Bound multipart buffering while leaving room for multiple images and their envelope.
const MAX_BODY = 5 * MAX_IMAGE_BYTES + 64 * 1024;
const fail = (status: number, error: ContentError["error"]) => Response.json({ error }, { status });
const errorStatus = { forbidden: 403, validation: 400, conflict: 409 } as const;

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new Blob(chunks as BlobPart[]);
}

export async function POST(request: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return fail(401, "forbidden");
  const session = await validateSessionToken(token);
  if (!session) return fail(401, "forbidden");
  if (session.mustChangePassword || !can("bookings.write", session.role) || !isSameOrigin(request)) return fail(403, "forbidden");
  if (Number(request.headers.get("content-length")) > MAX_BODY) return fail(413, "validation");

  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(contentType)) return fail(400, "validation");
  const body = await readBody(request);
  if (!body) return fail(413, "validation");
  const form = await new Response(body, { headers: { "content-type": contentType } }).formData().catch(() => null);
  const departureId = form?.get("departureId");
  const files = form?.getAll("file") ?? [];
  if (!isId(departureId) || !files.length || !files.every((file) => file instanceof File)) {
    return fail(400, "validation");
  }
  if (files.some((file) => file.size > MAX_IMAGE_BYTES)) return fail(413, "validation");
  if (files.some((file) => file.size === 0 || !IMAGE_TYPES.includes(file.type))) return fail(400, "validation");

  let uploaded = false;
  try {
    for (const file of files) {
      const result = await redactDbErrors("uploadAttachment", () => uploadAttachment({ departureId, file }));
      if ("error" in result) return fail(errorStatus[result.error], result.error);
      uploaded = true;
    }
    return Response.json({ ok: true }, { status: 201 });
  } finally {
    if (uploaded) revalidatePath("/admin/operaciones", "layout");
  }
}
