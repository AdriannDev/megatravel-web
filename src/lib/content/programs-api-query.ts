import { createHash } from "node:crypto";
import { PROGRAMS_API_SECTIONS, type loadProgramsApiSummaries } from "./programs-api-data";
import { parsePublicProgramCode } from "./public-program-url";

type Summary = NonNullable<Awaited<ReturnType<typeof loadProgramsApiSummaries>>>[number];
type Cursor = { after: number; fingerprint: string };
type ListQuery = { limit: number; since: string | null; cursor: Cursor | null };

const listKeys = new Set(["modificadosDesde", "limite", "cursor"]);
const timestamp = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("base64url");

function normalizeTimestamp(value: string): string | null {
  const match = timestamp.exec(value);
  if (!match) return null;
  const localUtc = `${match[1]}.${(match[2] ?? "").padEnd(3, "0")}Z`;
  const local = new Date(localUtc);
  const instant = new Date(value);
  if (!Number.isFinite(local.getTime()) || local.toISOString() !== localUtc || !Number.isFinite(instant.getTime())) return null;
  return instant.toISOString();
}

function encodeCursor(after: number, limit: number, since: string | null, fingerprint: string): string {
  const fields = [after, limit, since, fingerprint];
  return Buffer.from(JSON.stringify([...fields, digest(fields)])).toString("base64url");
}

function parseCursor(raw: string, limit: number, since: string | null): Cursor | null {
  if (!/^[A-Za-z0-9_-]{1,512}$/.test(raw)) return null;
  let fields: unknown;
  try {
    fields = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!Array.isArray(fields) || fields.length !== 5) return null;
  const [after, cursorLimit, cursorSince, fingerprint] = fields;
  if (typeof after !== "number" || parsePublicProgramCode(String(after)) !== after) return null;
  if (cursorLimit !== limit || cursorSince !== since || typeof fingerprint !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(fingerprint)) return null;
  return raw === encodeCursor(after, limit, since, fingerprint) ? { after, fingerprint } : null;
}

export function parseProgramsApiListQuery(params: URLSearchParams): ListQuery | null {
  const seen = new Set<string>();
  for (const key of params.keys()) {
    if (!listKeys.has(key) || seen.has(key)) return null;
    seen.add(key);
  }

  const rawLimit = params.get("limite") ?? "50";
  const limit = Number(rawLimit);
  if (!/^\d+$/.test(rawLimit) || limit < 1 || limit > 100) return null;

  const rawSince = params.get("modificadosDesde");
  const since = rawSince === null ? null : normalizeTimestamp(rawSince);
  if (rawSince !== null && since === null) return null;

  const rawCursor = params.get("cursor");
  const cursor = rawCursor === null ? null : parseCursor(rawCursor, limit, since);
  if (rawCursor !== null && cursor === null) return null;
  return { limit, since, cursor };
}

export function pageProgramsApi(summaries: readonly Summary[], { limit, since, cursor }: ListQuery) {
  const cutoff = since === null ? null : Date.parse(since);
  const filtered = cutoff === null ? summaries : summaries.filter((item) => Date.parse(item.lastModified) >= cutoff);
  let offset = 0;
  let fingerprint: string | undefined;
  if (cursor) {
    fingerprint = digest(filtered);
    if (fingerprint !== cursor.fingerprint) return { status: 409 } as const;
    offset = filtered.findIndex(({ code }) => code === cursor.after) + 1;
    if (offset === 0 || offset % limit !== 0 || offset === filtered.length) return { status: 400 } as const;
  }

  const end = offset + limit;
  const items = filtered.slice(offset, end);
  const nextCursor = end < filtered.length ? encodeCursor(filtered[end - 1].code, limit, since, fingerprint ?? digest(filtered)) : null;
  return { status: 200, page: { items, nextCursor } } as const;
}

export function parseProgramsApiSections(params: URLSearchParams) {
  if (params.size === 0) return PROGRAMS_API_SECTIONS;
  const raw = params.get("secciones");
  if (params.size !== 1 || raw === null) return null;
  const names = raw.split(",");
  const sections = PROGRAMS_API_SECTIONS.filter((name) => names.includes(name));
  return sections.length === names.length ? sections : null;
}
