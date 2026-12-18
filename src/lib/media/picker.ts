import { and, desc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "../../db/client";
import { mediaAssets } from "../../db/schema";
import { isSameOrigin } from "../auth/same-origin";
import { SESSION_COOKIE, redactDbErrors, validateSessionToken } from "../auth/session";
import { can } from "../content/permissions";
import { IMAGE_MAX_BYTES, uploadImage } from "./assets";
import { mediaSearch } from "./library";
import { type MediaFolder, isMediaFolder } from "./rules";
import { publicMediaUrl } from "./storage";

const contexts = {
  banners: { permission: "banners.write", uploadFolder: "banners" },
  aerolineas: { permission: "taxonomies.write", uploadFolder: "aerolineas" },
  tours: { permission: "taxonomies.write", uploadFolder: "tours_opcionales" },
  programas: { permission: "program_media.write", uploadFolder: "programas" },
  pasajeros: { permission: "program_media.write", uploadFolder: "experiencias_pasajeros" },
} as const;

export type PickerContext = keyof typeof contexts;
type MediaKind = (typeof mediaAssets.$inferSelect)["kind"];
export type PickerFilters = { folder?: MediaFolder; kind?: MediaKind; search?: string; page?: number; pageSize?: number };
type PickerItem = Pick<typeof mediaAssets.$inferSelect, "id" | "title" | "alt" | "folder" | "kind" | "width" | "height"> & { url: string | null };

async function pickerAccess(context: unknown) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (!session) return { error: "unauthenticated" } as const;
  if (session.mustChangePassword) return { error: "forbidden" } as const;
  if (typeof context !== "string" || !Object.hasOwn(contexts, context)) return { error: "validation" } as const;
  const { permission, uploadFolder } = contexts[context as PickerContext];
  if (!can(permission, session.role)) return { error: "forbidden" } as const;
  return { session, uploadFolder };
}

export async function listPickerMedia(context: unknown, filters: unknown): Promise<
  { items: PickerItem[]; nextPage: number | null } | { error: "unauthenticated" | "validation" | "forbidden" }
> {
  const access = await pickerAccess(context);
  if (access.error) return { error: access.error };
  if (typeof filters !== "object" || filters === null || Array.isArray(filters)) return { error: "validation" };
  const { folder, kind, search, page = 1, pageSize = 24, ...rest } = filters as Record<string, unknown>;
  if (Object.keys(rest).length
    || (folder !== undefined && (typeof folder !== "string" || !isMediaFolder(folder)))
    || (kind !== undefined && kind !== "image" && kind !== "video")
    || (search !== undefined && (typeof search !== "string" || search.length > 200 || search.includes("\0")))
    || typeof page !== "number" || !Number.isSafeInteger(page) || page < 1
    || typeof pageSize !== "number" || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 60
    || (page - 1) * pageSize > 2_147_483_647) return { error: "validation" };
  const logos = context === "aerolineas";
  if (logos && ((folder !== undefined && folder !== "aerolineas") || (kind !== undefined && kind !== "image"))) return { error: "validation" };
  const rows = await redactDbErrors("listPickerMedia", () => getDb().select({
    id: mediaAssets.id, folder: mediaAssets.folder, kind: mediaAssets.kind, title: mediaAssets.title, alt: mediaAssets.alt,
    width: mediaAssets.width, height: mediaAssets.height, objectKey: mediaAssets.objectKey, externalUrl: mediaAssets.externalUrl,
  }).from(mediaAssets).where(and(
    logos ? eq(mediaAssets.folder, "aerolineas") : folder === undefined ? undefined : eq(mediaAssets.folder, folder),
    logos ? eq(mediaAssets.kind, "image") : kind === undefined ? undefined : eq(mediaAssets.kind, kind), mediaSearch(search)))
    .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id)).limit(pageSize + 1).offset((page - 1) * pageSize));
  return {
    items: rows.slice(0, pageSize).map(({ objectKey, externalUrl, ...asset }) => ({
      ...asset, url: objectKey === null ? externalUrl : publicMediaUrl(objectKey),
    })),
    nextPage: rows.length > pageSize ? page + 1 : null,
  };
}

const failure = (status: number, code: string) => Response.json({ error: { code, details: [] } }, { status });
const accessErrors = {
  unauthenticated: [401, "UNAUTHENTICATED"],
  forbidden: [403, "FORBIDDEN"],
  validation: [400, "VALIDATION_ERROR"],
  too_large: [413, "PAYLOAD_TOO_LARGE"],
} as const;

export async function readMediaUpload(request: Request, maxFileBytes: number) {
  const maxBody = maxFileBytes + 16 * 1024;
  if (Number(request.headers.get("content-length") ?? 0) > maxBody) return { error: "too_large" } as const;
  const mime = request.headers.get("content-type") ?? "";
  if (!request.body || !/^multipart\/form-data\s*;/i.test(mime)) return { error: "validation" } as const;
  let size = 0;
  const stream = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > maxBody) controller.error(new RangeError("Multipart upload exceeds the body limit"));
      else controller.enqueue(chunk);
    },
  }));
  const form = await new Response(stream, { headers: { "content-type": mime } }).formData().catch(() => null);
  const file = form?.get("file");
  if (size > maxBody || (file instanceof File && file.size > maxFileBytes)) return { error: "too_large" } as const;
  if (!form || !(file instanceof File)) return { error: "validation" } as const;
  return { form, file };
}

/** Route-handler adapter; checks the context before reading multipart and uploads to its folder. */
export async function handlePickerImageUpload(context: unknown, request: Request): Promise<Response> {
  const access = await pickerAccess(context);
  if (access.error) {
    const [status, code] = accessErrors[access.error];
    return failure(status, code);
  }
  if (!isSameOrigin(request)) return failure(403, "FORBIDDEN");
  const upload = await readMediaUpload(request, IMAGE_MAX_BYTES);
  if (upload.error) {
    const [status, code] = accessErrors[upload.error];
    return failure(status, code);
  }
  const { form, file } = upload;
  const meta = { title: form.get("title") ?? undefined, alt: form.get("alt") ?? undefined, tags: form.get("tags") ?? undefined };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await redactDbErrors("uploadImage", () => uploadImage(bytes, access.uploadFolder, meta, access.session.userId));
  if ("error" in result) return result.error === "storage" ? failure(502, "STORAGE_ERROR") : failure(400, "VALIDATION_ERROR");
  return Response.json({ data: result }, { status: 201 });
}
