import { describe, expect, it } from "vitest";
import { type BannerRuleInput, FOLDER_PROFILES, isBannerActive, isCountdownActive, isMediaFolder, visibleBanners } from "./rules";

const LIMA = "America/Lima";
/** 2026-12-05 04:30 UTC = 2026-12-04 23:30 in Lima: dates differ by TZ, whatever the process TZ is. */
const lateNight = { timezone: LIMA, now: new Date("2026-12-05T04:30:00Z") };
const banner = (over: Partial<BannerRuleInput> = {}): BannerRuleInput => ({
  slot: "rompetrafico", state: "publicado", startsOn: null, endsOn: null, position: 1,
  updatedAt: new Date("2026-12-01T00:00:00Z"), id: "00000000-0000-4000-8000-000000000001", ...over,
});

describe("isBannerActive", () => {
  it("uses the agency calendar date, not UTC or the process TZ", () => {
    expect(isBannerActive(banner({ endsOn: "2026-12-04" }), lateNight)).toBe(true);
    expect(isBannerActive(banner({ startsOn: "2026-12-05" }), lateNight)).toBe(false);
    expect(isBannerActive(banner({ startsOn: "2026-12-05" }), { ...lateNight, timezone: "UTC" })).toBe(true);
  });

  it("includes both edges and accepts open ranges", () => {
    expect(isBannerActive(banner({ startsOn: "2026-12-04", endsOn: "2026-12-04" }), lateNight)).toBe(true);
    expect(isBannerActive(banner({ endsOn: "2026-12-03" }), lateNight)).toBe(false);
    expect(isBannerActive(banner(), lateNight)).toBe(true);
  });

  it("only shows published banners", () => {
    expect(isBannerActive(banner({ state: "borrador" }), lateNight)).toBe(false);
    expect(isBannerActive(banner({ state: "retirado" }), lateNight)).toBe(false);
  });
});

describe("isCountdownActive", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  it("runs only until its end instant", () => {
    expect(isCountdownActive(new Date("2026-12-05T12:00:01Z"), now)).toBe(true);
    expect(isCountdownActive(new Date("2026-12-05T12:00:00Z"), now)).toBe(false);
    expect(isCountdownActive(null, now)).toBe(false);
  });
});

describe("visibleBanners (UX R5/R10 A)", () => {
  it("keeps the first two per strip and the first popup by position; the hero keeps all", () => {
    const result = visibleBanners([
      banner({ position: 3 }), banner({ position: 1 }), banner({ position: 2 }),
      banner({ slot: "fin_catalogo_contador", position: 2 }), banner({ slot: "fin_catalogo_contador", position: 1, state: "borrador" }),
      banner({ slot: "popup", position: 2 }), banner({ slot: "popup", position: 1, endsOn: "2026-12-01" }),
      banner({ slot: "popup", position: 3 }),
      banner({ slot: "hero", position: 2 }), banner({ slot: "hero", position: 1 }), banner({ slot: "hero", position: 3 }),
    ], lateNight);
    expect(result.rompetrafico.map((b) => b.position)).toEqual([1, 2]);
    expect(result.fin_catalogo_contador.map((b) => b.position)).toEqual([2]);
    expect(result.popup.map((b) => b.position)).toEqual([2]);
    expect(result.hero.map((b) => b.position)).toEqual([1, 2, 3]);
  });

  it("breaks equal positions by updatedAt descending, then id, whatever the input order", () => {
    const older = banner({ slot: "popup", id: "a", updatedAt: new Date("2026-12-01T00:00:00Z") });
    const newer = banner({ slot: "popup", id: "b", updatedAt: new Date("2026-12-02T00:00:00Z") });
    const twin = banner({ slot: "popup", id: "c", updatedAt: new Date("2026-12-02T00:00:00Z") });
    const strip = [older, twin, newer].map((b) => ({ ...b, slot: "rompetrafico" as const }));
    for (const input of [[older, newer, twin], [twin, older, newer], [newer, twin, older]]) {
      expect(visibleBanners(input, lateNight).popup).toEqual([newer]);
    }
    for (const input of [strip, [...strip].reverse()]) {
      expect(visibleBanners(input, lateNight).rompetrafico.map((b) => b.id)).toEqual(["b", "c"]);
    }
  });

  it("returns empty slots when nothing is active", () => {
    expect(visibleBanners([banner({ state: "retirado" })], lateNight)).toEqual({ hero: [], rompetrafico: [], fin_catalogo: [], fin_catalogo_contador: [], popup: [] });
  });
});

it("FOLDER_PROFILES keeps banners uncropped up to 1600 px (013 D2(a)) and caps the rest", () => {
  expect(FOLDER_PROFILES.banners).toEqual({ maxWidth: 1600, crop: null });
  expect(FOLDER_PROFILES.programas).toEqual({ maxWidth: 1600, crop: null });
  expect(FOLDER_PROFILES.paises_banderas.maxWidth).toBe(400);
});

it("isMediaFolder knows the six folders", () => {
  expect(isMediaFolder("paises_banderas")).toBe(true);
  expect(isMediaFolder("otros")).toBe(false);
});
