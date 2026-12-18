"use client";

import { useState, useSyncExternalStore } from "react";

type Preferences = Readonly<{ analytics: boolean; social: boolean }>;
type SavedPreferences = Preferences & { version: number; expiresAt: number };
type PrivacySnapshot = {
  ready: boolean;
  preferences: Preferences | null;
  socialRevision: number;
};

const KEY = "megatravel.privacy";
const POLICY_VERSION = 1;
const LIFETIME_MS = 180 * 24 * 60 * 60 * 1000;
const MAX_TIMEOUT_MS = 2 ** 31 - 1;
const serverSnapshot: PrivacySnapshot = { ready: false, preferences: null, socialRevision: 0 };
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
      typeof value.analytics === "boolean" && typeof value.social === "boolean" &&
      typeof value.expiresAt === "number" && Number.isSafeInteger(value.expiresAt) &&
      value.expiresAt > now && value.expiresAt <= now + LIFETIME_MS
    ) return { version: POLICY_VERSION, analytics: value.analytics, social: value.social, expiresAt: value.expiresAt };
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
    preferences: value && { analytics: value.analytics, social: value.social },
    socialRevision: snapshot.socialRevision + (snapshot.ready && !value?.social ? 1 : 0),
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

export function savePreferences({ analytics, social }: Preferences) {
  const value = { version: POLICY_VERSION, analytics, social, expiresAt: Date.now() + LIFETIME_MS };
  applyPreferences(value);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Retain the current decision in memory and clear any stale saved choice when possible.
    try { window.localStorage.removeItem(KEY); } catch { /* Storage is unavailable. */ }
  }
}

function usePrivacySnapshot() {
  return useSyncExternalStore(subscribePrivacy, getPrivacySnapshot, () => serverSnapshot);
}

/** Public banner and preferences controls share the current document's decision. */
export function usePrivacy() {
  const { ready, preferences } = usePrivacySnapshot();
  return { ready, preferences, savePreferences };
}

/** Each consumer activates only its own media instance, even with global social consent. */
export function useSocialEmbed(resourceKey: string | null) {
  const { socialRevision } = usePrivacySnapshot();
  const [selection, setSelection] = useState<{ key: string; revision: number } | null>(null);
  const active = selection !== null && selection.key === resourceKey && selection.revision === socialRevision;
  if (selection !== null && !active) setSelection(null);

  return {
    active,
    activate: () => {
      if (resourceKey !== null) setSelection({ key: resourceKey, revision: socialRevision });
    },
  };
}
