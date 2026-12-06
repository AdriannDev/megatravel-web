import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { ProgramCardProps } from "../../components/programs/program-card";
import type { AgencyContact } from "../../components/programs/program-detail";
import { getDb } from "../../db/client";
import { programRelated, programs, settings } from "../../db/schema";
import { PUBLIC_CATALOG_TAG, programTag } from "./cache";
import { getPublishedProgramJson, type ProgramJson } from "./export";
import { safeHttpsUrl } from "./format";
import { parseMtpe } from "./mtpe";
import { loadPublishedCatalogSnapshot } from "./public-catalog";

// Server-only. Spec 004 Parte 2 §6 (Board P5–P7 option a): data of the public route /programas/[codigo].

export type PublicAgencyConfig = {
  contact: AgencyContact;
  legalNotice: string | null;
  /** Public HTTPS base URL without trailing slash (e.g. "https://bloqueosmegatravel.pe"), or null when not configured. */
  siteUrl: string | null;
};

export type PublishedProgramDetail = {
  program: ProgramJson;
  agency: PublicAgencyConfig;
  shareUrl: string | null;
  relatedPrograms: ProgramCardProps[];
};

const RELATED_LIMIT = 4;

/** R15: same rule as GET /api/programas/[codigo], but strict: no prefix, spaces, sign, decimals or leading zero. */
export const parsePublicProgramCode = (raw: string): number | null => (/^[1-9]\d{0,9}$/.test(raw) ? parseMtpe(raw) : null);

const text = (value: string | null | undefined) => value?.trim() || null;
// R22: values that could break out of a mailto:/tel: link are dropped, never escaped into one.
const email = (value: string | undefined) => {
  const trimmed = text(value);
  return trimmed && /^[\w.+-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(trimmed) ? trimmed : null;
};
// Any control character (CR, LF, tab...) anywhere, even around the value, drops the phone: never a multi-line tel: link.
const phone = (value: string | undefined) => {
  const trimmed = value && /[\u0000-\u001f\u007f]/.test(value) ? null : text(value);
  return trimmed && /^\+?[\d ().-]{6,20}$/.test(trimmed) && /\d{6}/.test(trimmed.replace(/\D/g, "")) ? trimmed : null;
};

/** R17, R22: an https origin (optionally with a path), without credentials, query, fragment or trailing slash. */
function siteUrl(value: string | undefined): string | null {
  const href = safeHttpsUrl(text(value));
  if (!href) return null;
  const url = new URL(href);
  return url.search || url.hash ? null : `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}

/** R17: WhatsApp and legal notice from the settings row; email, phone and public URL from optional env (P7 a). */
export async function getAgencyConfig(): Promise<PublicAgencyConfig> {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  const [row] = await getDb().select({ whatsapp: settings.whatsapp, legalNotice: settings.legalNotice }).from(settings);
  return {
    contact: {
      whatsapp: text(row?.whatsapp),
      email: email(process.env.AGENCY_CONTACT_EMAIL),
      phone: phone(process.env.AGENCY_CONTACT_PHONE),
    },
    legalNotice: text(row?.legalNotice),
    siteUrl: siteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  };
}

const nextDeparture = (program: ProgramJson) => program.departures[0].date;
const toCard = (program: ProgramJson): ProgramCardProps => ({
  program, departuresHref: `/programas/${program.code}#salidas`, detailHref: `/programas/${program.code}`, image: null,
});

type ProgramDetailRecord = { program: ProgramJson; manualCodes: number[]; zoneCodes: number[] };

/** R16, R18: the program (available today in settings.timezone) and the codes of its candidate related programs. */
async function getProgramDetailRecord(code: number): Promise<ProgramDetailRecord | null> {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG, programTag(code));
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  const program = await getPublishedProgramJson(code);
  if (!program || program.departures.length === 0) return null;
  const db = getDb();
  const ownColumn = (column: typeof programs.id | typeof programs.zoneId) =>
    db.select({ value: column }).from(programs).where(eq(programs.mtpeCode, code));
  const [manual, zonePeers] = await Promise.all([
    db.select({ code: programs.mtpeCode }).from(programRelated).innerJoin(programs, eq(programRelated.relatedId, programs.id))
      .where(inArray(programRelated.programId, ownColumn(programs.id))).orderBy(asc(programRelated.position)),
    db.select({ code: programs.mtpeCode }).from(programs)
      .where(and(inArray(programs.zoneId, ownColumn(programs.zoneId)), eq(programs.state, "publicado"), ne(programs.mtpeCode, code))),
  ]);
  return { program, manualCodes: manual.map((row) => row.code), zoneCodes: zonePeers.map((row) => row.code) };
}

/**
 * R16, R18, R20: a published program with at least one departure available today (settings.timezone), or null for
 * notFound(). Not cached itself: it joins sibling cache entries (each ≤ 60 s), so the snapshot that decides which
 * related programs are available is never frozen inside the per-program entry (R20, RNF-07: ≤ 60 s after the day
 * changes). Related programs are resolved in memory against that snapshot (RF-04, no N+1).
 */
export async function getPublishedProgramDetail(code: number): Promise<PublishedProgramDetail | null> {
  // The snapshot is requested first: it must never be awaited inside getProgramDetailRecord's cache entry.
  const [snapshot, record, agency] = await Promise.all([
    loadPublishedCatalogSnapshot(), getProgramDetailRecord(code), getAgencyConfig(),
  ]);
  if (!record) return null;
  const { program, manualCodes, zoneCodes } = record;
  // The snapshot already holds only published programs with a departure available today (RF-04).
  const available = new Map(snapshot.map((entry) => [entry.program.code, entry.program]));
  const others = (codes: number[]) =>
    codes.filter((other) => other !== code).flatMap((other) => available.get(other) ?? []);
  const related = manualCodes.length > 0
    ? others(manualCodes)
    : others(zoneCodes)
      .sort((a, b) => nextDeparture(a).localeCompare(nextDeparture(b)) || a.code - b.code).slice(0, RELATED_LIMIT);
  return {
    program,
    agency,
    shareUrl: agency.siteUrl ? `${agency.siteUrl}/programas/${program.code}` : null,
    relatedPrograms: related.map(toCard),
  };
}
