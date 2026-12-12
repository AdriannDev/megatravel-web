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

export function whatsappQuoteUrl(whatsapp: string | null | undefined, message: string): string | null {
  const digits = whatsapp?.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}
