// Spec 009 §6, R21: MTPE code format. Pure and importable from Client Components. The database stores only the number.

const MAX_INT = 2_147_483_647; // PostgreSQL integer (mtpe_code)

/** 10038 → `MTPE-10038`. */
export const formatMtpe = (code: number) => `MTPE-${code}`;

/** `MTPE-10038`, `mtpe-10038` or ` 10038 ` → 10038; anything else (`MTPE-`, `0`, `-5`, `10038a`) → null. */
export function parseMtpe(text: string): number | null {
  const match = /^\s*(?:mtpe-)?(\d+)\s*$/i.exec(text);
  const code = match ? Number(match[1]) : 0;
  return code > 0 && code <= MAX_INT ? code : null;
}
