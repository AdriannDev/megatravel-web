/**
 * MobileBooking — fixed price and booking bar for ≤ 760 px (UX8, brechas D22, prototype `App.tsx` .mobile-booking).
 * A Server Component (no interaction). Task 3 places it once, as the last child of the program page; it renders an
 * in-flow spacer of the bar's height so the end of the page is never covered.
 *
 * Props:
 * - `title` (string), `code` (number): used in the WhatsApp quote message.
 * - `fromPrice` (number | null): «Desde USD X»; null reads «Tarifa · Consultar».
 * - `bookingUrl` (string | null): «Reservar» target; without a safe HTTPS URL it goes to `#salidas`.
 * - `whatsapp?` (string | null): agency WhatsApp; without it «Cotizar» is hidden.
 */
import { formatUsd, safeHttpsUrl } from "../../../lib/content/format";
import { buttonOrange, buttonOutline, programQuoteUrl } from ".";

type MobileBookingProps = {
  title: string;
  code: number;
  fromPrice: number | null;
  bookingUrl: string | null;
  whatsapp?: string | null;
};

const barHeight = "h-[calc(83px+env(safe-area-inset-bottom))]";

export function MobileBooking({ title, code, fromPrice, bookingUrl, whatsapp }: MobileBookingProps) {
  const quoteUrl = programQuoteUrl(whatsapp, title, code);
  return (
    <>
      <div aria-hidden="true" className={`${barHeight} min-[761px]:hidden print:hidden`} />
      <aside aria-label="Tarifa y reserva" className={`fixed inset-x-0 bottom-0 z-30 grid min-h-[calc(83px+env(safe-area-inset-bottom))] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2.5
        border-t border-home-border bg-home-surface px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-2.5 font-home shadow-detail-mobile-bar min-[761px]:hidden print:hidden`}>
        <p className="grid min-w-0 gap-px">
          <span className="text-[11px] text-home-catalog-muted">{fromPrice === null ? "Tarifa" : "Desde"}</span>
          <strong className="truncate text-[17px] tracking-[-.3px] text-home-ink tabular-nums">{fromPrice === null ? "Consultar" : formatUsd(fromPrice)}</strong>
        </p>
        {quoteUrl && (
          <a href={quoteUrl} target="_blank" rel="noopener noreferrer" className={`${buttonOutline} min-h-[49px] px-4 text-[15px] max-[370px]:px-3 max-[370px]:text-sm`}>
            Cotizar<span className="sr-only"> por WhatsApp (se abre en una pestaña nueva)</span>
          </a>
        )}
        <a href={safeHttpsUrl(bookingUrl) ?? "#salidas"} className={`${buttonOrange} min-h-[49px] min-w-[106px] px-4 text-[15px] max-[370px]:min-w-0 max-[370px]:px-3 max-[370px]:text-sm`}>
          Reservar
        </a>
      </aside>
    </>
  );
}
