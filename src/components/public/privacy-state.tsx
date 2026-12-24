"use client";

import { useSyncExternalStore } from "react";

type Preferences = Readonly<{ analytics: boolean }>;
type SavedPreferences = Preferences & { version: number; expiresAt: number };
type PrivacySnapshot = {
  ready: boolean;
  preferences: Preferences | null;
};

const KEY = "megatravel.privacy";
const POLICY_VERSION = 1;
const LIFETIME_MS = 180 * 24 * 60 * 60 * 1000;
const MAX_TIMEOUT_MS = 2 ** 31 - 1;
const serverSnapshot: PrivacySnapshot = { ready: false, preferences: null };
const listeners = new Set<() => void>();
let snapshot = serverSnapshot;
let expiresAt = 0;
let expiryTimer: ReturnType<typeof setTimeout> | undefined;

function readPreferences(): SavedPreferences | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    const value: Partial<SavedPreferences> | null = raw === null ? null : JSON.parse(raw);
    const now = Date.now();
    if (value?.version === POLICY_VERSION &&
      typeof value.analytics === "boolean" &&
      typeof value.expiresAt === "number" && Number.isSafeInteger(value.expiresAt) &&
      value.expiresAt > now && value.expiresAt <= now + LIFETIME_MS
    ) return { version: POLICY_VERSION, analytics: value.analytics, expiresAt: value.expiresAt };
  } catch {
    // Storage can be disabled or contain an invalid record.
  }
  return null;
}

function scheduleExpiry() {
  clearTimeout(expiryTimer);
  if (expiresAt === 0) return;
  const remaining = expiresAt - Date.now();
  if (remaining <= 0) {
    applyPreferences(null);
    return;
  }
  expiryTimer = setTimeout(scheduleExpiry, Math.min(remaining, MAX_TIMEOUT_MS));
}

function applyPreferences(value: SavedPreferences | null) {
  expiresAt = value?.expiresAt ?? 0;
  snapshot = {
    ready: true,
    preferences: value && { analytics: value.analytics },
  };
  scheduleExpiry();
  for (const notify of listeners) notify();
}

export function subscribePrivacy(notify: () => void) {
  listeners.add(notify);
  if (!snapshot.ready) {
    window.addEventListener("storage", (event) => {
      if (event.key === KEY || event.key === null) applyPreferences(readPreferences());
    });
    applyPreferences(readPreferences());
  }
  return () => { listeners.delete(notify); };
}

export function getPrivacySnapshot(): PrivacySnapshot {
  return snapshot;
}

export function hasAnalyticsConsent(): boolean {
  return snapshot.preferences?.analytics === true && expiresAt > Date.now();
}

export function savePreferences({ analytics }: Preferences) {
  const value = { version: POLICY_VERSION, analytics, expiresAt: Date.now() + LIFETIME_MS };
  applyPreferences(value);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Retain the current decision in memory and clear any stale saved choice when possible.
    try { window.localStorage.removeItem(KEY); } catch { /* Storage is unavailable. */ }
  }
}

/** Public banner and preferences controls share the current document's decision. */
export function usePrivacy() {
  const { ready, preferences } = useSyncExternalStore(subscribePrivacy, getPrivacySnapshot, () => serverSnapshot);
  return { ready, preferences, savePreferences };
}
