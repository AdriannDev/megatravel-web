import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { recordCmsAudit } from "../admin/audit";
import { programDownloadKind, programDownloads, programs } from "../../db/schema";
import { safeHttpsUrl } from "../content/format";
import { type ContentError, VALIDATION, isId, isVersion } from "../content/programs";
import { removeR2Object } from "./assets";
import { publicMediaUrl, putMediaObject } from "./storage";
import { DOWNLOAD_MAX_BYTES, sniffDownload } from "./validate";

export type DownloadKind = (typeof programDownloadKind.enumValues)[number];
export type ProgramDownload = { kind: DownloadKind; mode: "upload" | "link"; url: string; fileName: string | null; bytes: number | null };
type DownloadInput = { programId: unknown; version: unknown; kind: unknown };
type Target = { programId: string; version: number; kind: DownloadKind };
type DownloadValues = Required<Pick<typeof programDownloads.$inferInsert, "mode" | "objectKey" | "externalUrl" | "fileName" | "mimeType" | "bytes">>;

const CONFLICT: ContentError = { error: "conflict" };
const STORAGE_ERROR = { error: "storage" } as const;

function isTarget(input: DownloadInput): input is Target {
  return isId(input.programId) && isVersion(input.version) && programDownloadKind.enumValues.some((kind) => kind === input.kind);
}

export async function getProgramDownloads(programId: string): Promise<Partial<Record<DownloadKind, ProgramDownload>>> {
  const downloads: Partial<Record<DownloadKind, ProgramDownload>> = {};
  if (!isId(programId)) return downloads;
  const rows = await getDb().select().from(programDownloads).where(eq(programDownloads.programId, programId));
  for (const { kind, mode, objectKey, externalUrl, fileName, bytes } of rows) {
    const url = objectKey ? publicMediaUrl(objectKey) : safeHttpsUrl(externalUrl);
    if (url) downloads[kind] = { kind, mode, url, fileName, bytes };
  }
  return downloads;
}

export async function getPublicProgramDownloads(programId: string): Promise<{ wordUrl?: string; pdfUrl?: string; socialContentUrl?: string }> {
  const { word, pdf, social } = await getProgramDownloads(programId);
  return {
    ...(word && { wordUrl: word.url }),
    ...(pdf && { pdfUrl: pdf.url }),
    ...(social && { socialContentUrl: social.url }),
  };
}

async function writeDownload({ programId, version, kind }: Target, values: DownloadValues | null, actor: string) {
  const result = await getDb().transaction(async (tx) => {
    const [program] = await tx.update(programs).set({ updatedBy: actor, version: sql`${programs.version} + 1` })
      .where(and(eq(programs.id, programId), eq(programs.version, version))).returning({ version: programs.version });
    if (!program) return CONFLICT;
    const slot = and(eq(programDownloads.programId, programId), eq(programDownloads.kind, kind));
    if (!values) {
      const [previous] = await tx.delete(programDownloads).where(slot).returning({ objectKey: programDownloads.objectKey });
      if (previous) await recordCmsAudit(tx, { entity: "program", entityId: programId, actor, action: "baja", summary: { fields: [kind] } });
      return { version: program.version, previous };
    }
    const [previous] = await tx.select({ objectKey: programDownloads.objectKey }).from(programDownloads).where(slot);
    await tx.insert(programDownloads).values({ programId, kind, ...values, createdBy: actor, updatedBy: actor })
      .onConflictDoUpdate({ target: [programDownloads.programId, programDownloads.kind], set: { ...values, updatedBy: actor } });
    await recordCmsAudit(tx, { entity: "program", entityId: programId, actor, action: previous ? "cambio" : "alta", summary: { fields: [kind] } });
    return { version: program.version, previous };
  });
  if ("error" in result) return result;
  if (result.previous?.objectKey) await removeR2Object(result.previous.objectKey);
  return { version: result.version };
}

export async function setDownloadLink(input: DownloadInput & { url: unknown; mode?: unknown }, actor: string) {
  if (!isTarget(input) || (input.mode !== undefined && input.mode !== "link") || typeof input.url !== "string"
    || /[\u0000-\u001f\u007f]/.test(input.url)) return VALIDATION;
  const url = safeHttpsUrl(input.url.trim());
  if (!url) return VALIDATION;
  const values = { mode: "link", externalUrl: url, objectKey: null, fileName: null, mimeType: null, bytes: null } as const;
  const result = await writeDownload(input, values, actor);
  if ("error" in result) return result;
  return { ...result, kind: input.kind, mode: values.mode, url, fileName: null, bytes: null };
}

export function clearDownload(input: DownloadInput, actor: string) {
  return isTarget(input) ? writeDownload(input, null, actor) : Promise.resolve(VALIDATION);
}

export async function uploadProgramDownload(input: DownloadInput & { file: File }, actor: string) {
  if (!isTarget(input) || input.kind === "social" || input.file.size > DOWNLOAD_MAX_BYTES) return VALIDATION;
  const content = Buffer.from(await input.file.arrayBuffer());
  const verified = sniffDownload(input.kind, content, input.file.name);
  if (!verified) return VALIDATION;
  const name = (input.file.name.split(/[/\\]/).at(-1) ?? "").replace(/\.[^.]*$/, "");
  const base = name.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-z\d.-]+/gi, "_")
    .slice(0, 120).replace(/^[_.-]+|[_.-]+$/g, "");
  const fileName = `${base || "descriptivo"}.${verified.extension}`;
  const environment = process.env.RAILWAY_ENVIRONMENT_NAME?.trim().toLowerCase() || "local";
  const objectKey = `${environment}/descargables/${input.programId.toLowerCase()}/${randomUUID()}.${verified.extension}`;
  const url = publicMediaUrl(objectKey);
  if (!url) return STORAGE_ERROR;
  try {
    await putMediaObject(objectKey, content, verified.mimeType, `attachment; filename="${fileName}"`);
  } catch {
    await removeR2Object(objectKey);
    return STORAGE_ERROR;
  }
  const values = { mode: "upload", objectKey, externalUrl: null, fileName, mimeType: verified.mimeType, bytes: content.length } as const;
  const result = await writeDownload(input, values, actor).catch(async (error: unknown) => {
    await removeR2Object(objectKey);
    throw error;
  });
  if ("error" in result) {
    await removeR2Object(objectKey);
    return result;
  }
  return { ...result, kind: input.kind, mode: values.mode, url, fileName, bytes: values.bytes };
}
