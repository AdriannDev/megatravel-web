import { and, desc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "../../db/client";
import { mediaAssets } from "../../db/schema";
import { SESSION_COOKIE, redactDbErrors, validateSessionToken } from "../auth/session";
import { can } from "../content/permissions";
import { IMAGE_MAX_BYTES, uploadImage } from "./assets";
import { type MediaFolder, isMediaFolder } from "./rules";
import { publicMediaUrl } from "./storage";

const contexts = {
  banners: { permission: "banners.write", uploadFolder: "banners" },
  tours: { permission: "taxonomies.write", uploadFolder: "tours_opcionales" },
} as const;

export type PickerContext = keyof typeof contexts;
type MediaKind = (typeof mediaAssets.$inferSelect)["kind"];
export type PickerFilters = { folder?: MediaFolder; kind?: MediaKind; page?: number; pageSize?: number };
type PickerItem = Pick<typeof mediaAssets.$inferSelect, "id" | "title" | "alt" | "folder" | "kind" | "width" | "height"> & { url: string | null };

async function pickerAccess(context: unknown) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (!session) return { error: "unauthenticated" } as const;
  if (context !== "banners" && context !== "tours") return { error: "validation" } as const;
  const { permission, uploadFolder } = contexts[context];
  if (!can(permission, session.role)) return { error: "forbidden" } as const;
  return { session, uploadFolder };
}

export async function listPickerMedia(context: unknown, filters: unknown): Promise<
  { items: PickerItem[]; nextPage: number | null } | { error: "unauthenticated" | "validation" | "forbidden" }
> {
  const access = await pickerAccess(context);
  if (access.error) return { error: access.error };
  if (typeof filters !== "object" || filters === null || Array.isArray(filters)) return { error: "validation" };
  const { folder, kind, page = 1, pageSize = 24, ...rest } = filters as Record<string, unknown>;
  if (Object.keys(rest).length
    || (folder !== undefined && (typeof folder !== "string" || !isMediaFolder(folder)))
    || (kind !== undefined && kind !== "image" && kind !== "video")
    || typeof page !== "number" || !Number.isSafeInteger(page) || page < 1
    || typeof pageSize !== "number" || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 60
    || (page - 1) * pageSize > 2_147_483_647) return { error: "validation" };
  const rows = await redactDbErrors("listPickerMedia", () => getDb().select({
    id: mediaAssets.id, folder: mediaAssets.folder, kind: mediaAssets.kind, title: mediaAssets.title, alt: mediaAssets.alt,
    width: mediaAssets.width, height: mediaAssets.height, objectKey: mediaAssets.objectKey, externalUrl: mediaAssets.externalUrl,
  }).from(mediaAssets).where(and(folder === undefined ? undefined : eq(mediaAssets.folder, folder), kind === undefined ? undefined : eq(mediaAssets.kind, kind)))
    .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id)).limit(pageSize + 1).offset((page - 1) * pageSize));
  return {
    items: rows.slice(0, pageSize).map(({ objectKey, externalUrl, ...asset }) => ({
      ...asset, url: objectKey === null ? externalUrl : publicMediaUrl(objectKey),
    })),
    nextPage: rows.length > pageSize ? page + 1 : null,
  };
}

const MAX_BODY = IMAGE_MAX_BYTES + 16 * 1024;
const failure = (status: number, code: string) => Response.json({ error: { code, details: [] } }, { status });
const accessErrors = {
  unauthenticated: [401, "UNAUTHENTICATED"],
  forbidden: [403, "FORBIDDEN"],
  validation: [400, "VALIDATION_ERROR"],
} as const;

/** Route-handler adapter; checks the context before reading multipart and uploads to its folder. */
export async function handlePickerImageUpload(context: unknown, request: Request): Promise<Response> {
  const access = await pickerAccess(context);
  if (access.error) {
    const [status, code] = accessErrors[access.error];
    return failure(status, code);
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return failure(413, "PAYLOAD_TOO_LARGE");
  const mime = request.headers.get("content-type") ?? "";
  if (!request.body || !/^multipart\/form-data\s*;/i.test(mime)) return failure(400, "VALIDATION_ERROR");
  let size = 0;
  const stream = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > MAX_BODY) controller.error(new RangeError("Multipart image upload exceeds the body limit"));
      else controller.enqueue(chunk);
    },
  }));
  const form = await new Response(stream, { headers: { "content-type": mime } }).formData().catch(() => null);
  const file = form?.get("file");
  if (size > MAX_BODY || (file instanceof File && file.size > IMAGE_MAX_BYTES)) return failure(413, "PAYLOAD_TOO_LARGE");
  if (!form || !(file instanceof File)) return failure(400, "VALIDATION_ERROR");
  const meta = { title: form.get("title") ?? undefined, alt: form.get("alt") ?? undefined, tags: form.get("tags") ?? undefined };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await redactDbErrors("uploadImage", () => uploadImage(bytes, access.uploadFolder, meta, access.session.userId));
  if ("error" in result) return result.error === "storage" ? failure(502, "STORAGE_ERROR") : failure(400, "VALIDATION_ERROR");
  return Response.json({ data: result }, { status: 201 });
}
