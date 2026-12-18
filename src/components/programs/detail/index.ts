/** Shared styles and helpers of the program page islands (safe in Server Components; the hook is in `use-media-query.ts`) (prototype `styles.css` .button, .icon-button, .eyebrow). */
import { formatDepartureDate, whatsappQuoteUrl } from "../../../lib/content/format";
import { formatMtpe } from "../../../lib/content/mtpe";

export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy";
export const galleryArrow = "print:hidden absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:ring-4 focus-visible:ring-black/60 aria-disabled:opacity-60 [&>svg]:drop-shadow-[0_1px_2px_black]";
const button = `inline-flex min-h-11 items-center justify-center gap-2 rounded-home-md border px-[18px] py-2.5 text-center text-sm font-bold leading-tight transition-colors motion-reduce:transition-none ${focusRing}`;
export const buttonOrange = `${button} border-transparent bg-home-orange text-home-reserve-ink hover:bg-home-orange-hover active:bg-home-orange-active`;
export const buttonBlue = `${button} border-transparent bg-home-blue text-white hover:bg-home-blue-hover`;
export const buttonOutline = `${button} border-home-navy bg-home-surface text-home-navy hover:bg-home-outline-hover`;
export const buttonSubtle = `${button} border-home-outline-border bg-home-surface font-semibold text-home-navy hover:border-home-outline-hover-border hover:bg-home-outline-hover`;
export const iconButtonShape = `inline-grid size-11 flex-none place-items-center rounded-full border transition-colors disabled:opacity-60 motion-reduce:transition-none ${focusRing}`;
export const iconButton = `${iconButtonShape} border-home-outline-border bg-home-surface text-home-navy hover:enabled:bg-home-outline-hover`;
export const eyebrow = "text-[11px] font-bold uppercase leading-[1.23] tracking-[1.7px] text-home-eyebrow";
export const photoTag = "inline-flex items-center gap-1 rounded-home-sm bg-home-ink/60 px-[7px] py-1 text-[10px] font-semibold leading-[14px] text-white";

/** Page container of the detail sections (prototype `.container`); `--detail-gutter` may be set by the page. */
export const container = "mx-auto w-[min(1320px,calc(100%-2*var(--detail-gutter,clamp(24px,4.167vw,60px))))]";

export const compactQuery = "(max-width: 760px)";
export const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function scrollBehavior(): ScrollBehavior {
  return matchMedia(reducedMotionQuery).matches ? "instant" : "smooth";
}

/** WhatsApp quote link for the program, optionally for one departure date; null without a WhatsApp number. */
export function programQuoteUrl(whatsapp: string | null | undefined, title: string, code: number, date?: string) {
  const departure = date ? ` con salida el ${formatDepartureDate(date)}` : "";
  return whatsappQuoteUrl(whatsapp, `Hola, quiero cotizar ${title} (${formatMtpe(code)})${departure}.`);
}
