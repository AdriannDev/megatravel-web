"use client";

import Script from "next/script";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { isGa4MeasurementId } from "../../lib/content/public-analytics-config";
import { parseMtpe } from "../../lib/content/mtpe";
import { hasAnalyticsConsent, subscribePrivacy, usePrivacy } from "./privacy-state";

export type AnalyticsPage =
  | { kind: "home"; canonicalUrl: string }
  | { kind: "program"; canonicalUrl: string; mtpe: number };

type PublicAction =
  | { name: "download_click"; type: "pdf" | "word" | "social" }
  | { name: "contact_click"; channel: "whatsapp" | "email" | "phone" }
  | { name: "share_click"; method?: "native" | "copy" };

type PageParameters = { page_location: string; mtpe?: number };
type AnalyticsWindow = typeof window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
} & Partial<Record<`ga-disable-${string}`, boolean>>;

const advertisingDenied = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
} as const;

let activePage: { measurementId: string; params: PageParameters } | null = null;
let lastLocation: string | null = null;
let viewed = false;
let loadedId: string | null = null;
let configuredId: string | null = null;
let observedId: string | null = null;
let consentInitialized = false;

function pageParameters(page: AnalyticsPage | null): PageParameters | null {
  if (!page) return null;
  let url: URL;
  try {
    url = new URL(page.canonicalUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const page_location = `${url.origin}${url.pathname}`;
  if (page.kind === "home") return url.pathname === "/" ? { page_location } : null;
  if (page.kind !== "program" || parseMtpe(String(page.mtpe)) !== page.mtpe) return null;
  const match = /^\/programas\/([1-9][0-9]*)-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(url.pathname);
  if (!match || Number(match[1]) !== page.mtpe || match[2].length > 80) return null;
  return { page_location, mtpe: page.mtpe };
}

function browserLocation() {
  return `${window.location.origin}${window.location.pathname}`;
}

function subscribeLocation(notify: () => void) {
  window.addEventListener("popstate", notify);
  return () => window.removeEventListener("popstate", notify);
}

function expireGaCookies() {
  try {
    const names = document.cookie.split(";")
      .map((entry) => entry.trim().split("=", 1)[0])
      .filter((name) => /^_ga(?:_[a-z0-9]+)?$/i.test(name));
    const labels = window.location.hostname.split(".");
    for (const name of new Set(names)) {
      const expired = `${name}=; Max-Age=0; Path=/; Secure`;
      document.cookie = expired;
      for (let i = 0; i < labels.length - 1; i++) {
        document.cookie = `${expired}; Domain=${labels.slice(i).join(".")}`;
      }
    }
  } catch {
    // Browser policies can block access to cookies.
  }
}

function observeConsent(measurementId: string) {
  if (observedId === measurementId) return;
  observedId = measurementId;
  const syncConsent = () => {
    if (observedId !== measurementId) return;
    if (hasAnalyticsConsent()) {
      sendView();
      return;
    }
    (window as AnalyticsWindow)[`ga-disable-${measurementId}`] = true;
    expireGaCookies();
  };
  // The tag survives client navigation, so observe revocation for the document's lifetime.
  subscribePrivacy(syncConsent);
  syncConsent();
}

function initializeConsent() {
  if (consentInitialized) return;
  const browser = window as AnalyticsWindow;
  try {
    browser.dataLayer ??= [];
    browser.gtag ??= function () {
      // The Google tag reads native Arguments objects from the command queue.
      browser.dataLayer?.push(arguments.valueOf());
    };
    browser.gtag("consent", "default", { ...advertisingDenied, analytics_storage: "denied" });
    consentInitialized = true;
  } catch {
    // Leave tracking disabled if the vendor queue is unavailable.
  }
}

function sendView() {
  const browser = window as AnalyticsWindow;
  if (!activePage || !hasAnalyticsConsent() || activePage.params.page_location !== browserLocation()) return;
  const { measurementId, params } = activePage;
  if (!consentInitialized || loadedId !== measurementId || !browser.gtag) return;

  try {
    browser[`ga-disable-${measurementId}`] = false;
    if (configuredId !== measurementId) {
      browser.gtag("consent", "update", { ...advertisingDenied, analytics_storage: "granted" });
      browser.gtag("js", new Date());
      browser.gtag("config", measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_path: "/",
        ignore_referrer: true,
        page_referrer: "",
        page_title: "",
        page_location: params.page_location,
      });
      configuredId = measurementId;
    }
    if (!viewed) {
      browser.gtag("event", params.mtpe === undefined ? "page_view" : "program_view", params);
      viewed = true;
    }
  } catch {
    // Tracking must not interfere with the public page.
  }
}

/** Call from the existing public action handlers. The active page supplies URL and MTPE. */
export function trackPublicEvent(action: PublicAction): void {
  if (!activePage || !hasAnalyticsConsent() || configuredId !== activePage.measurementId) return;
  const { measurementId, params } = activePage;
  const browser = window as AnalyticsWindow;
  if (browser[`ga-disable-${measurementId}`] || params.page_location !== browserLocation()) return;

  try {
    switch (action.name) {
      case "contact_click":
        if (["whatsapp", "email", "phone"].includes(action.channel)) {
          browser.gtag?.("event", action.name, { ...params, channel: action.channel });
        }
        break;
      case "download_click":
        if (params.mtpe !== undefined && ["pdf", "word", "social"].includes(action.type)) {
          browser.gtag?.("event", action.name, { ...params, file_type: action.type });
        }
        break;
      case "share_click":
        if (params.mtpe !== undefined && (action.method === undefined || ["native", "copy"].includes(action.method))) {
          browser.gtag?.("event", action.name, action.method === undefined ? params : { ...params, method: action.method });
        }
        break;
    }
  } catch {
    // Keep the action independent from vendor availability.
  }
}

/** Mount in PublicShell with server-provided props. Pass page=null for unmeasured public pages. */
export function Ga4Analytics({ measurementId, page }: { measurementId: string | null; page: AnalyticsPage | null }) {
  const { preferences } = usePrivacy();
  // App Router can update browser history during commit, after the new page renders.
  const currentLocation = useSyncExternalStore(subscribeLocation, browserLocation, () => "");
  const params = pageParameters(page);
  const location = params?.page_location ?? null;
  const mtpe = params?.mtpe;
  const enabledId = measurementId && isGa4MeasurementId(measurementId) ? measurementId : null;

  useLayoutEffect(() => {
    if (enabledId) observeConsent(enabledId);
    const committedLocation = browserLocation();
    const current = location === committedLocation ? location : null;
    if (lastLocation !== current && (current || (lastLocation && lastLocation !== committedLocation))) {
      lastLocation = current;
      viewed = false;
    }
    if (!enabledId || !current) return;
    activePage = { measurementId: enabledId, params: mtpe === undefined
      ? { page_location: current } : { page_location: current, mtpe } };
    if (hasAnalyticsConsent()) initializeConsent();
    sendView();
    return () => {
      activePage = null;
      (window as AnalyticsWindow)[`ga-disable-${enabledId}`] = true;
    };
  }, [enabledId, location, mtpe, currentLocation, preferences?.analytics]);

  if (!enabledId || !location || !preferences?.analytics || !hasAnalyticsConsent() || location !== currentLocation) return null;
  return (
    <Script
      id={`megatravel-ga4-${enabledId}`}
      src={`https://www.googletagmanager.com/gtag/js?id=${enabledId}`}
      strategy="afterInteractive"
      referrerPolicy="no-referrer"
      onLoad={(event) => {
        if (event?.type !== "load") return;
        loadedId = enabledId;
        sendView();
      }}
    />
  );
}
