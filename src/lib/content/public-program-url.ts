import { parseMtpe } from "./mtpe";

const MAX_SLUG_LENGTH = 80;

/** The HTML route keeps the same strict numeric identity as the public API and downloads. */
export const parsePublicProgramCode = (raw: string): number | null => (/^[1-9]\d{0,9}$/.test(raw) ? parseMtpe(raw) : null);

export function parsePublicProgramSegment(raw: string): number | null {
  const separator = raw.indexOf("-");
  if (separator === -1) return parsePublicProgramCode(raw);
  const slug = raw.slice(separator + 1);
  if (slug.length > MAX_SLUG_LENGTH || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return parsePublicProgramCode(raw.slice(0, separator));
}

export function buildPublicProgramPath(code: number, title: string): string {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, MAX_SLUG_LENGTH).replace(/-$/, "");
  return `/programas/${code}-${slug || "programa"}`;
}
