import React from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatMonthYear, formatShortDate, formatUsd, safeHttpsUrl, whatsappQuoteUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";
import { ProgramActionBar } from "./action-bar";
import { DeparturesCalendar } from "./departures-calendar";
import { type ProgramCardImage, type ProgramCardProps } from "./program-card";
import { DetailPhoto, DetailSections, detailLink } from "./program-detail-sections";

export type AgencyContact = {
  whatsapp?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type ProgramDownloads = {
  wordUrl?: string | null;
  pdfUrl?: string | null;
  socialContentUrl?: string | null;
  conditionsUrl?: string | null;
};

export type PassengerPhoto = ProgramCardImage & { caption: string };

export type ProgramDetailMedia = {
  heroImage?: ProgramCardImage | null;
  gallery?: ProgramCardImage[];
  visualImage?: ProgramCardImage | null;
  itineraryPhotos?: PassengerPhoto[];
};

export type ProgramDetailProps = {
  program: ProgramJson;
  contact?: AgencyContact;
  legalNotice?: string | null;
  shareUrl?: string | null;
  downloads?: ProgramDownloads;
  media?: ProgramDetailMedia;
  passengerPhotos?: PassengerPhoto[];
  relatedPrograms?: ProgramCardProps[];
  embedsAllowed?: boolean;
  showPendingActions?: boolean;
};

const panel = "space-y-2 rounded-lg border border-web-border p-4";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";
const cta = `${detailLink} justify-center rounded-lg px-4 py-2`;

export function ProgramDetail({
  program, contact, shareUrl, downloads, media, showPendingActions, ...sections
}: ProgramDetailProps) {
  const { code, title, days, nights, countries, cities, categories, fromPrice, meganetUrl } = program;
  const mtpe = formatMtpe(code);
  const reserveUrl = safeHttpsUrl(meganetUrl);
  const quoteUrl = whatsappQuoteUrl(contact?.whatsapp, `Hola, quiero cotizar ${title} (${mtpe}).`);
  const visible = program.departures.filter(({ quota }) => quota === null || quota > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const previous = visible.find(({ priceDouble }) => priceDouble === fromPrice)?.pricePrevious ?? null;
  const byMonth = new Map<string, Set<string>>();
  for (const { date } of visible) {
    const month = date.slice(0, 7);
    if (!byMonth.has(month)) byMonth.set(month, new Set());
    byMonth.get(month)?.add(date);
  }
  const indicators = [[days, "días"], [nights, "noches"], [countries.length, "países"], [cities.length, "ciudades"]] as const;
  const flight = [program.flightLabel, program.airRoute, ...program.airlines].filter((line) => line?.trim());
  const labels = [program.zone, ...categories, program.featuredLabel, program.isCruise && "Crucero"].filter(Boolean);
  const gallery = media?.gallery?.filter(({ url }) => safeHttpsUrl(url)) ?? [];
  const heroImage = media?.heroImage && safeHttpsUrl(media.heroImage.url) ? media.heroImage : null;

  return (
    <article className="mx-auto grid w-full min-w-0 max-w-7xl gap-8 bg-web-surface p-4 font-sans text-base text-web-ink wrap-anywhere">
      <header className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-web-muted">
              {labels.map((label, index) => <span key={index}>{label}</span>)}
              <span className="rounded-lg bg-web-brand/10 px-2 py-1 text-web-brand">{mtpe}</span>
            </p>
            <h1 id="detalle-programa" tabIndex={-1} className={`text-3xl font-semibold ${focus}`}>{title}</h1>
          </div>
          {(reserveUrl || quoteUrl) && <div className="flex flex-wrap gap-2 print:hidden">
            {reserveUrl && <a href={reserveUrl} target="_blank" rel="noopener noreferrer" className={`${cta} bg-web-reserve text-web-on-reserve`}>
              Reservar ahora<span className="sr-only">. Se abre en una pestaña nueva</span>
            </a>}
            {quoteUrl && <a href={quoteUrl} className={`${cta} bg-web-brand text-web-on-brand`}>Contactar asesor</a>}
          </div>}
        </div>
        <div className="group/hero grid items-start gap-4 xl:has-[>figure_img]:grid-cols-[3fr_2fr] xl:has-[>figure_img]:[&>aside]:row-span-2 print:grid-cols-1">
          {(heroImage || gallery.length > 0) && <figure className="hidden min-w-0 space-y-2 has-[img]:block">
            {heroImage && <DetailPhoto image={heroImage} preload />}
            {gallery.length > 0 && <div className="hidden grid-cols-3 gap-2 has-[img]:grid md:grid-cols-5">
              {gallery.map((photo, index) => <DetailPhoto key={index} image={photo} />)}
            </div>}
          </figure>}
          <aside className="grid min-w-0 gap-4 md:grid-cols-2 xl:group-has-[>figure_img]/hero:grid-cols-1 print:grid-cols-1">
            <ul className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              {indicators.map(([value, label], index) => (index < 2 || value > 0) && (
                <li key={label} className="rounded-lg border border-web-border bg-web-brand/5 p-2 text-center">
                  <strong className="block text-xl">{value}</strong> <span className="text-sm text-web-muted">{label}</span>
                </li>
              ))}
            </ul>
            <div className={panel}>
              {fromPrice === null || visible.length === 0 ? <p className="text-web-muted">Precio no disponible</p> : <>
                <p className="text-sm text-web-muted">Desde</p>
                <p className="flex flex-wrap items-baseline gap-2">
                  {previous !== null && previous > fromPrice && <del className="text-web-muted">
                    <span className="sr-only">Precio anterior </span>{formatUsd(previous)}
                  </del>}
                  <strong className="text-3xl font-semibold"><span className="sr-only">Precio vigente </span>{formatUsd(fromPrice)}</strong>
                </p>
                <p className="text-sm text-web-muted">Por persona en habitación doble</p>
              </>}
            </div>
            {flight.length > 0 && <div className={`${panel} bg-web-brand/5`}>
              {flight.map((line, index) => <p key={index} className={index === 0 ? "font-semibold" : "text-web-muted"}>{line}</p>)}
            </div>}
            {fromPrice !== null && byMonth.size > 0 && <div className={panel}>
              <a href="#salidas" className={`${detailLink} text-web-brand print:hidden`}>Ver salidas con precios</a>
              <ul className="divide-y divide-web-border/40">
                {Array.from(byMonth, ([month, dates]) => <li key={month} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="font-semibold">{formatMonthYear(`${month}-01`)}</span>
                  <span className="flex flex-wrap gap-2">{Array.from(dates, (date) => (
                    <time key={date} dateTime={date} className="rounded-lg bg-web-brand/10 px-2 py-1 text-sm text-web-brand">
                      <span className="sr-only">{formatShortDate(date)}</span><span aria-hidden="true">{Number(date.slice(-2))}</span>
                    </time>
                  ))}</span>
                </li>)}
              </ul>
            </div>}
          </aside>
          <div className="grid min-w-0 gap-4">
            {(countries.length > 0 || cities.length > 0) && <div className={`${panel} bg-web-brand/5`}>
              {countries.length > 0 && <p><strong>Países</strong> {countries.join(" · ")}</p>}
              {cities.length > 0 && <p><strong>Ciudades</strong> {cities.join(" · ")}</p>}
            </div>}
            <ProgramActionBar title={title} shareUrl={shareUrl} downloads={downloads} showPendingActions={showPendingActions} />
          </div>
        </div>
      </header>
      <DeparturesCalendar code={code} title={title} departures={visible} meganetUrl={meganetUrl} whatsapp={contact?.whatsapp} />
      <DetailSections program={program} contact={contact} quoteUrl={quoteUrl} downloads={downloads} media={media} {...sections} />
    </article>
  );
}
