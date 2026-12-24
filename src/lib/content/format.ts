const usd = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  trailingZeroDisplay: "stripIfInteger",
});
const shortDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const shortWeekday = new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" });

/** Matches HTML comments and tags, including angle brackets in quoted attribute values. */
const TAG = /<!--[\s\S]*?(?:-->|$)|<\/?[a-z](?:"[^"]*"|'[^']*'|[^"'<>])*>/gi;

/** Strips tags and replaces literal "<" with the fullwidth less-than sign (U+FF1C). */
export function plain(text: string): string {
  return text.replace(TAG, "").replaceAll("<", "\uFF1C");
}

export function formatUsd(amount: number): string {
  return `USD ${usd.format(amount)}`;
}

export function formatShortDate(isoDate: string): string {
  return shortDate.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatDepartureDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const weekday = shortWeekday.format(date).replace(/\.$/, "");
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${shortDate.format(date)}`;
}

export function formatMonthYear(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const month = monthName.format(date);
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${date.getUTCFullYear()}`;
}

export function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value || !/^https:\/\/[^/\\\s]/i.test(value)) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const PASTE_SPACES = /[\p{White_Space}\p{Default_Ignorable_Code_Point}]/gu;
const INTERNATIONAL_PREFIX = /^(?:\+|00)/;
type WhatsAppInput = { digits: string; error?: never }
  | { error: "whatsapp_country_code" | "whatsapp_number" | "whatsapp_link"; digits?: never };

function whatsappDigits(digits: string): WhatsAppInput {
  if (/^[0-9]{0,9}$/.test(digits)) return { error: "whatsapp_country_code" };
  if (!/^[1-9][0-9]{9,14}$/.test(digits)) return { error: "whatsapp_number" };
  return { digits };
}

function whatsappNumber(value: string): WhatsAppInput {
  if (!value) return { digits: "" };
  if (!/^\+?[0-9().-]+$/.test(value)) return { error: "whatsapp_number" };
  return whatsappDigits(value.replace(/[().-]/g, "").replace(INTERNATIONAL_PREFIX, ""));
}

export function normalizeWhatsApp(value: string): WhatsAppInput {
  const input = value.replace(PASTE_SPACES, "");
  if (!/[:/?#\\]/.test(input)) return whatsappNumber(input);

  // Check the typed authority and path before URL parsing can canonicalize either.
  const link = /^https:\/\/([^/?#]+)(\/[^?#]*)(?:\?([^#]*))?(?:#.*)?$/i.exec(input);
  const host = link?.[1].toLowerCase();
  const path = link?.[2].replace(/\/$/, "") ?? "";
  if (host === "wa.me" && /^\/[0-9]+$/.test(path)) return whatsappDigits(path.slice(1));
  if ((host === "api.whatsapp.com" || host === "web.whatsapp.com") && path === "/send") {
    // Preserve a literal "+" in the phone value during form-style query decoding.
    const phones = new URLSearchParams(link?.[3]?.replaceAll("+", "%2B")).getAll("phone");
    if (phones.length === 1 && phones[0]) {
      return whatsappDigits(phones[0].replace(PASTE_SPACES, "").replace(INTERNATIONAL_PREFIX, ""));
    }
  }
  return { error: "whatsapp_link" };
}

export function whatsappQuoteUrl(whatsapp: string | null | undefined, message: string): string | null {
  const { digits } = whatsappNumber(whatsapp?.replace(PASTE_SPACES, "") ?? "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}
