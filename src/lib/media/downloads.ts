import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { recordCmsAudit } from "../admin/audit";
import { departures, programDownloadKind, programDownloads, programListItems, programs, settings } from "../../db/schema";
import { plain, safeHttpsUrl } from "../content/format";
import { type ContentError, VALIDATION, isId, isVersion } from "../content/programs";
import { isDepartureAvailable } from "../content/rules";
import { hoursSince } from "../content/time";
import { removeR2Object } from "./assets";
import { publicMediaUrl, putMediaObject } from "./storage";
import { DOWNLOAD_MAX_BYTES, sniffDownload } from "./validate";

export type DownloadKind = (typeof programDownloadKind.enumValues)[number];
type StoredMode = "upload" | "link";
type DocumentKind = Exclude<DownloadKind, "social">;
export type ProgramDownload<Mode extends StoredMode | "auto" = StoredMode> = Mode extends "auto"
  ? { kind: DocumentKind; mode: Mode; url: string | null; available: boolean; unavailableReason: "not_public" | "no_text" | null }
  : { kind: DownloadKind; mode: Mode; url: string; fileName: string | null; bytes: number | null };
type ResolvedDownload = ProgramDownload<StoredMode | "auto"> & { available: boolean };
type DownloadMap<T> = Partial<Record<DownloadKind, T>>;
type DownloadContext = { code: number; eligible: boolean; conditions: string[]; legalNotice: string | null };
type SelectDb = Pick<ReturnType<typeof getDb>, "select">;
type DownloadSnapshot = { db: SelectDb; context: DownloadContext };
type ResolveOptions = { resolveAvailability: true; snapshot?: DownloadSnapshot };
type DownloadInput = { programId: unknown; version: unknown; kind: unknown };
type Target = { programId: string; version: number; kind: DownloadKind };
type DownloadValues = Required<Pick<typeof programDownloads.$inferInsert, "mode" | "objectKey" | "externalUrl" | "fileName" | "mimeType" | "bytes">>;

const CONFLICT: ContentError = { error: "conflict" };
const STORAGE_ERROR = { error: "storage" } as const;

function isTarget(input: DownloadInput): input is Target {
  return isId(input.programId) && isVersion(input.version) && programDownloadKind.enumValues.some((kind) => kind === input.kind);
}

function storedDownload({ kind, mode, objectKey, externalUrl, fileName, bytes }: typeof programDownloads.$inferSelect): ProgramDownload | null {
  if (mode === "auto") return null;
  const url = objectKey ? publicMediaUrl(objectKey) : safeHttpsUrl(externalUrl);
  return url ? { kind, mode, url, fileName, bytes } : null;
}

function automaticDownload(kind: DocumentKind, { code, eligible }: DownloadContext, hasText: boolean): ResolvedDownload {
  const unavailableReason = kind === "conditions" && !hasText ? "no_text" : eligible ? null : "not_public";
  const available = unavailableReason === null;
  const type = kind === "conditions" ? "condiciones" : kind;
  return { kind, mode: "auto", available, unavailableReason, url: available ? `/programas/${code}/descargables/${type}` : null };
}

async function resolvedDownloads(programId: string, { db, context }: DownloadSnapshot): Promise<DownloadMap<ResolvedDownload>> {
  const rows = await db.select().from(programDownloads).where(eq(programDownloads.programId, programId));
  const hasText = Boolean(context.legalNotice?.trim()) || context.conditions.some((condition) => condition.trim() !== "");
  const downloads: DownloadMap<ResolvedDownload> = {};
  for (const row of rows) {
    if (row.mode === "auto" && row.kind !== "social") {
      downloads[row.kind] = automaticDownload(row.kind, context, hasText);
    } else {
      const stored = storedDownload(row);
      if (stored) downloads[row.kind] = { ...stored, available: context.eligible };
    }
  }
  if (hasText && !rows.some((row) => row.kind === "conditions")) {
    downloads.conditions = automaticDownload("conditions", context, hasText);
  }
  return downloads;
}

async function resolveEditorDownloads(programId: string) {
  return getDb().transaction(async (db) => {
    const [program] = await db.select({
      mtpeCode: programs.mtpeCode, state: programs.state, useGlobalConditions: programs.useGlobalConditions, legalNotice: programs.legalNotice,
    }).from(programs).where(eq(programs.id, programId));
    if (!program) return {};
    const [config] = await db.select({ timezone: settings.timezone, conditions: settings.defaultConditions, legalNotice: settings.legalNotice }).from(settings);
    const local = program.useGlobalConditions ? [] : await db.select({ body: programListItems.body }).from(programListItems)
      .where(and(eq(programListItems.programId, programId), eq(programListItems.kind, "condicion")));
    const publishedDepartures = program.state === "publicado" ? await db.select({
      state: departures.state, date: departures.date, quota: departures.quota, retirementLeadDays: departures.retirementLeadDays,
    }).from(departures).where(and(eq(departures.programId, programId), eq(departures.state, "publicado"))) : [];
    const now = new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));
    const clock = { timezone: config?.timezone ?? "America/Lima", now };
    const conditions = program.useGlobalConditions ? config?.conditions ?? [] : local.map((row) => row.body);
    return resolvedDownloads(programId, { db, context: {
      code: program.mtpeCode,
      eligible: publishedDepartures.some((departure) => isDepartureAvailable(departure, clock)),
      conditions: conditions.map(plain),
      legalNotice: plain(program.legalNotice ?? config?.legalNotice ?? ""),
    } });
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}

export function getProgramDownloads(programId: string): Promise<DownloadMap<ProgramDownload>>;
export function getProgramDownloads(programId: string, options: ResolveOptions): Promise<DownloadMap<ResolvedDownload>>;
export async function getProgramDownloads(programId: string, options?: ResolveOptions) {
  if (!isId(programId)) return {};
  if (options) {
    return options.snapshot ? resolvedDownloads(programId, options.snapshot) : resolveEditorDownloads(programId);
  }
  const downloads: DownloadMap<ProgramDownload> = {};
  const rows = await getDb().select().from(programDownloads).where(eq(programDownloads.programId, programId));
  for (const row of rows) {
    const stored = storedDownload(row);
    if (stored) downloads[row.kind] = stored;
  }
  return downloads;
}

export async function getPublicProgramDownloads(programId: string, snapshot?: DownloadSnapshot) {
  const { word, pdf, social, conditions } = await getProgramDownloads(programId, { resolveAvailability: true, snapshot });
  return {
    ...(word?.available && word.url && { wordUrl: word.url }),
    ...(pdf?.available && pdf.url && { pdfUrl: pdf.url }),
    ...(social?.available && social.url && { socialContentUrl: social.url }),
    ...(conditions?.available && conditions.url && { conditionsUrl: conditions.url, conditionsMode: conditions.mode }),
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
      await recordCmsAudit(tx, { entity: "program", entityId: programId, actor, action: "baja", summary: { fields: [kind] } });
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

export async function setProgramDownloadAuto(input: DownloadInput, actor: string) {
  if (!isTarget(input) || input.kind === "social") return VALIDATION;
  const values = { mode: "auto", externalUrl: null, objectKey: null, fileName: null, mimeType: null, bytes: null } as const;
  const result = await writeDownload(input, values, actor);
  return "error" in result ? result : { ...result, kind: input.kind, mode: values.mode };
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
