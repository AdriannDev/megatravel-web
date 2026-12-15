import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountHooks } from "../programs/detail/hook-harness";

vi.mock("react", { spy: true });

const key = "megatravel.privacy";
const duration = 180 * 24 * 60 * 60 * 1000;
let privacy: typeof import("./privacy-state");
let storage: Map<string, string>;
let getItem: ReturnType<typeof vi.fn>;
let setItem: ReturnType<typeof vi.fn>;
let browser: EventTarget;

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
  browser = new EventTarget();
  storage = new Map();
  getItem = vi.fn((name: string) => storage.get(name) ?? null);
  setItem = vi.fn((name: string, value: string) => storage.set(name, value));
  vi.stubGlobal("window", Object.assign(browser, { localStorage: { getItem, setItem } }));
  privacy = await import("./privacy-state");
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function preferences() {
  return privacy.getPrivacySnapshot().preferences;
}

describe("public privacy state", () => {
  it("starts pending and persists only the policy version, permissions and expiry", () => {
    const unsubscribe = privacy.subscribePrivacy(() => {});
    expect(privacy.getPrivacySnapshot()).toMatchObject({ ready: true, preferences: null });
    expect(setItem).not.toHaveBeenCalled();
    const choice = { analytics: false, social: true };
    privacy.savePreferences(choice);
    expect(preferences()).toEqual(choice);
    expect(JSON.parse(storage.get(key)!)).toEqual({ version: 1, ...choice, expiresAt: Date.now() + duration });
    unsubscribe();
  });

  it("restores a rejection on a later visit", () => {
    storage.set(key, JSON.stringify({ version: 1, analytics: false, social: false, expiresAt: Date.now() + duration }));
    const unsubscribe = privacy.subscribePrivacy(() => {});
    expect(preferences()).toEqual({ analytics: false, social: false });
    unsubscribe();
  });

  it.each([
    ["outdated version", { version: 0 }],
    ["nonboolean permission", { social: "yes" }],
    ["past expiry", { expiresAt: 1 }],
    ["expiry beyond the policy limit", { expiresAt: Number.MAX_SAFE_INTEGER }],
  ])("ignores a saved choice with %s", (_name, override) => {
    storage.set(key, JSON.stringify({ version: 1, analytics: true, social: true, expiresAt: Date.now() + duration, ...override }));
    const unsubscribe = privacy.subscribePrivacy(() => {});
    expect(preferences()).toBeNull();
    unsubscribe();
  });

  it("expires an accepted choice while the page stays open", () => {
    const unsubscribe = privacy.subscribePrivacy(() => {});
    privacy.savePreferences({ analytics: true, social: true });
    vi.advanceTimersByTime(duration - 1);
    expect(preferences()?.analytics).toBe(true);
    vi.advanceTimersByTime(1);
    expect(preferences()).toBeNull();
    unsubscribe();
  });

  it("keeps an in-memory choice across subscription remounts when storage fails", () => {
    getItem.mockImplementation(() => { throw new Error("Storage blocked"); });
    setItem.mockImplementation(() => { throw new Error("Storage blocked"); });
    privacy.subscribePrivacy(() => {})();
    privacy.savePreferences({ analytics: true, social: false });
    privacy.subscribePrivacy(() => {})();
    expect(preferences()).toEqual({ analytics: true, social: false });
  });

  it("observes a revocation saved in another tab", () => {
    const unsubscribe = privacy.subscribePrivacy(() => {});
    privacy.savePreferences({ analytics: true, social: true });
    const value = JSON.stringify({ version: 1, analytics: false, social: false, expiresAt: Date.now() + duration });
    storage.set(key, value);
    browser.dispatchEvent(Object.assign(new Event("storage"), {
      key, storageArea: window.localStorage, newValue: value,
    }));
    expect(preferences()).toEqual({ analytics: false, social: false });
    unsubscribe();
  });

  it("activates one social resource on request and resets it after rejection", () => {
    const unsubscribe = privacy.subscribePrivacy(() => {});
    let embed: ReturnType<typeof privacy.useSocialEmbed>;
    let choice: ReturnType<typeof privacy.usePrivacy>;
    const mount = mountHooks(({ resourceKey }) => {
      embed = privacy.useSocialEmbed(resourceKey);
      choice = privacy.usePrivacy();
      return null;
    }, { resourceKey: "instagram-one" });
    expect(embed!.active).toBe(false);
    mount.act(() => embed.activate());
    expect(embed!.active).toBe(true);
    expect(choice!.preferences).toBeNull();
    expect(setItem).not.toHaveBeenCalled();
    mount.render({ resourceKey: "instagram-two" });
    expect(embed!.active).toBe(false);
    mount.render({ resourceKey: "instagram-one" });
    expect(embed!.active).toBe(false);
    mount.act(() => embed.activate());
    choice!.savePreferences({ analytics: true, social: true });
    mount.render();
    expect(embed!.active).toBe(true);
    choice!.savePreferences({ analytics: true, social: false });
    mount.render();
    expect(embed!.active).toBe(false);
    mount.act(() => embed.activate());
    choice!.savePreferences({ analytics: false, social: false });
    mount.render();
    expect(embed!.active).toBe(false);
    mount.unmount();
    unsubscribe();
  });
});
