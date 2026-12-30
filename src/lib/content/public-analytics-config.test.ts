import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicAnalyticsConfig } from "./public-analytics-config";

afterEach(() => vi.unstubAllEnvs());

describe("getPublicAnalyticsConfig", () => {
  it("is off by default", () => {
    vi.stubEnv("ANALYTICS_PROVIDER", undefined);
    vi.stubEnv("ANALYTICS_SITE_ID", "G-TEST123456");
    expect(getPublicAnalyticsConfig(true)).toBeNull();
  });

  it("returns only the validated public ID for an eligible host", () => {
    vi.stubEnv("ANALYTICS_PROVIDER", "ga4");
    vi.stubEnv("ANALYTICS_SITE_ID", " G-TEST123456 ");
    expect(getPublicAnalyticsConfig(true)).toBe("G-TEST123456");
    expect(getPublicAnalyticsConfig(false)).toBeNull();
  });

  it.each(["off", "gtm"])("disables provider %s", (provider) => {
    vi.stubEnv("ANALYTICS_PROVIDER", provider);
    vi.stubEnv("ANALYTICS_SITE_ID", "G-TEST123456");
    expect(getPublicAnalyticsConfig(true)).toBeNull();
  });

  it.each([undefined, "", "UA-123456-1", "G-X", "G-TEST123456&l=anotherLayer"])("rejects ID %s", (id) => {
    vi.stubEnv("ANALYTICS_PROVIDER", "ga4");
    vi.stubEnv("ANALYTICS_SITE_ID", id);
    expect(getPublicAnalyticsConfig(true)).toBeNull();
  });
});
