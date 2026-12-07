/**
 * Pure media and banner rules (spec 005 §6: R2, R5, UX R5/R10 A).
 * No database, network or R2; callers pass plain values plus the agency clock.
 */
import type { Clock, ContentState } from "../content/rules";
import { todayIn } from "../content/time";

const MEDIA_FOLDERS = [
  "programas",
  "tours_opcionales",
  "experiencias_pasajeros",
  "aerolineas",
  "paises_banderas",
  "banners",
] as const;
export type MediaFolder = (typeof MEDIA_FOLDERS)[number];

export function isMediaFolder(value: string): value is MediaFolder {
  return (MEDIA_FOLDERS as readonly string[]).includes(value);
}

/** Image output per folder: `banners` is cropped to 16:9, the rest keep their ratio up to `maxWidth`. */
export const FOLDER_PROFILES: Record<MediaFolder, { maxWidth: number; crop: { width: number; height: number } | null }> = {
  programas: { maxWidth: 1600, crop: null },
  tours_opcionales: { maxWidth: 900, crop: null },
  experiencias_pasajeros: { maxWidth: 900, crop: null },
  aerolineas: { maxWidth: 400, crop: null },
  paises_banderas: { maxWidth: 400, crop: null },
  banners: { maxWidth: 1200, crop: { width: 1200, height: 675 } },
};

export type BannerSlot = "hero" | "rompetrafico" | "inicio_grilla" | "popup";

export type BannerRuleInput = {
  slot: BannerSlot;
  state: ContentState;
  /** ISO calendar dates "YYYY-MM-DD" (Postgres `date`); null = open-ended. */
  startsOn: string | null;
  endsOn: string | null;
  position: number;
  /** Tie-breakers for equal positions: most recently updated first, then id. */
  updatedAt: Date;
  id: string;
};

/** R5: published and "today" in the agency time zone within [startsOn, endsOn], both inclusive. */
export function isBannerActive(banner: Omit<BannerRuleInput, "slot" | "position">, clock: Clock): boolean {
  if (banner.state !== "publicado") return false;
  const today = todayIn(clock.timezone, clock.now);
  return (banner.startsOn === null || banner.startsOn <= today) && (banner.endsOn === null || today <= banner.endsOn);
}

/** The countdown runs while its end instant is still in the future. */
export function isCountdownActive(countdownEndsAt: Date | null, now: Date): boolean {
  return countdownEndsAt !== null && countdownEndsAt.getTime() > now.getTime();
}

/** UX R5/R10 A: the first two pieces per strip and only the first popup; the hero shows all. */
const SLOT_LIMITS: Record<BannerSlot, number> = { hero: Infinity, rompetrafico: 2, inicio_grilla: 2, popup: 1 };

/** Stable order: `position`, then `updatedAt` descending, then `id`, so equal positions never depend on input order. */
function byPosition(a: BannerRuleInput, b: BannerRuleInput): number {
  return a.position - b.position || b.updatedAt.getTime() - a.updatedAt.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** Active banners of each slot, in stable position order, cut to the slot limit. */
export function visibleBanners<T extends BannerRuleInput>(banners: readonly T[], clock: Clock): Record<BannerSlot, T[]> {
  const result: Record<BannerSlot, T[]> = { hero: [], rompetrafico: [], inicio_grilla: [], popup: [] };
  const active = banners.filter((banner) => isBannerActive(banner, clock)).sort(byPosition);
  for (const banner of active) {
    const slot = result[banner.slot];
    if (slot.length < SLOT_LIMITS[banner.slot]) slot.push(banner);
  }
  return result;
}
