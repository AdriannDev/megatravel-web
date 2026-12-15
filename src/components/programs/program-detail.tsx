import { ChevronLeft, ChevronRight, Globe2, MapPin, Moon, Plane, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatUsd, safeHttpsUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";
import type { PublishedProgramDetail } from "../../lib/content/public-detail";
import { ProgramActionBar } from "./action-bar";
import { DepartureDateSummary, DeparturesCalendar } from "./departures-calendar";
import { buttonOrange, container, eyebrow, focusRing } from "./detail";
import { ContactDialogButton } from "./detail/detail-dialogs";
import { Gallery } from "./detail/gallery";
import { MobileBooking } from "./detail/mobile-booking";
import { ProgramNav } from "./detail/program-nav";
import type { ProgramCardImage, ProgramCardProps } from "./program-card";
import { conditionsOf, DetailSections, detailSectionIds, GalleryReel, photoUrl } from "./program-detail-sections";

export type AgencyContact = {
  whatsapp?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type PassengerPhoto = ProgramCardImage & { caption: string };

export type ProgramDetailMedia = {
  heroImage?: ProgramCardImage | null;
  cardImage?: ProgramCardImage | null;
  gallery?: ProgramCardImage[];
  visualImage?: ProgramCardImage | null;
  itineraryPhotos?: PassengerPhoto[];
};

type DetailCountry = { name: string; iso2: string | null; flagUrl: string | null };
type DetailAirline = { name: string; iata: string | null; logoUrl: string | null; logoBg: string | null };
export type DetailTour = ProgramJson["optionalTours"][number] & { city: string | null; imageUrl: string | null };

export type ProgramDetailProps = {
  program: ProgramJson;
  contact?: AgencyContact;
  shareUrl?: string | null;
  downloads?: PublishedProgramDetail["downloads"];
  media?: ProgramDetailMedia;
  passengerPhotos?: PassengerPhoto[];
  relatedPrograms?: ProgramCardProps[];
  /** Spec 017 §4: catalog countries with flags; without them the program's country names are listed. */
  countries?: DetailCountry[];
  /** Spec 017 §4: catalog airlines with logos; without them the program's airline names are used. */
  airlines?: DetailAirline[];
  /** Spec 017 §4: optional tours with city and catalog image; without them `program.optionalTours`. */
  optionalTours?: DetailTour[];
  generalTermsUrl?: string | null;
  showPendingActions?: boolean;
};

const panel = "rounded-home-lg border border-home-border";
const colorHex = /^#[0-9a-f]{6}$/i;

/** Regional-indicator emoji of an ISO 3166-1 alpha-2 code («TR» → 🇹🇷); null for anything else. */
function flagEmoji(iso2: string | null) {
  if (!iso2 || !/^[a-z]{2}$/i.test(iso2)) return null;
  return String.fromCodePoint(...[...iso2.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

/** The program page (spec 017 §3): presentation, sticky nav, departures, the descriptive sections and the mobile bar. */
export function ProgramDetail({
  program, contact, shareUrl, downloads, media, passengerPhotos = [], relatedPrograms = [],
  countries, airlines, optionalTours, generalTermsUrl, showPendingActions,
}: ProgramDetailProps) {
  const { code, title, bookingUrl } = program;
  const departures = [...program.departures].sort((a, b) => a.date.localeCompare(b.date));
  const tours = optionalTours ?? program.optionalTours.map((tour) => ({ ...tour, city: null, imageUrl: null }));
  const experiencePhotos = passengerPhotos.flatMap((photo) => photoUrl(photo.url) ? [{ ...photo, url: photoUrl(photo.url) ?? "" }] : []);
  const sectionData = {
    program, media, tours, passengerPhotos: experiencePhotos, relatedPrograms,
    conditions: conditionsOf({ program, downloads, generalTermsUrl }),
  };
  const sections = detailSectionIds(sectionData);

  return (
    <article className="min-w-0 bg-home-surface font-home text-base leading-normal text-home-ink-body wrap-break-word
      [--detail-gutter:clamp(24px,4.167vw,60px)] max-[760px]:[--detail-gutter:20px] max-[370px]:[--detail-gutter:16px] print:[--detail-gutter:15px]">
      <Presentation program={program} departures={departures} contact={contact} shareUrl={shareUrl} downloads={downloads}
        media={media} countries={countries} airlines={airlines} showPendingActions={showPendingActions} />
      <ProgramNav title={title} code={code} bookingUrl={bookingUrl} sections={sections} />
      <DeparturesCalendar code={code} title={title} departures={departures} bookingUrl={bookingUrl} whatsapp={contact?.whatsapp} />
      <DetailSections {...sectionData} whatsapp={contact?.whatsapp} />
      <MobileBooking title={title} code={code} fromPrice={program.fromPrice} bookingUrl={bookingUrl} whatsapp={contact?.whatsapp} />
    </article>
  );
}

type PresentationProps = Pick<ProgramDetailProps, "program" | "contact" | "shareUrl" | "downloads" | "media" | "countries" |
  "airlines" | "showPendingActions"> & { departures: ProgramJson["departures"] };

function Presentation({ program, departures, contact, shareUrl, downloads, media, countries, airlines, showPendingActions }: PresentationProps) {
  const { code, title, zones, days, nights, cities, fromPrice } = program;
  const reserveUrl = safeHttpsUrl(program.bookingUrl);
  const places = countries ?? program.countries.map((name) => ({ name, iso2: null, flagUrl: null }));
  const carriers = airlines ?? program.airlines.map((name) => ({ name, iata: null, logoUrl: null, logoBg: null }));
  const photos = [media?.heroImage, ...(media?.gallery ?? [])]
    .flatMap((photo) => photo && photoUrl(photo.url) ? [{ ...photo, url: photoUrl(photo.url) ?? "" }] : []);
  // Days and nights always show; a country or city count of 0 means no data, so it is left out (spec §1).
  const stats = ([[days, "días", Sun], [nights, "noches", Moon], [places.length, "países", Globe2], [cities.length, "ciudades", MapPin]] as const)
    .filter(([value], index) => index < 2 || value > 0);
  const previous = departures.find(({ priceDouble }) => priceDouble === fromPrice)?.pricePrevious ?? null;
  const flightTitle = program.flightLabel?.trim() || carriers[0]?.name;

  return (
    <section aria-labelledby="detalle-programa" className={`${container} pb-16 pt-3.5 max-[760px]:pb-9 max-[760px]:pt-0 print:pb-6 print:pt-0`}>
      <Breadcrumbs zone={zones[0]} title={title} />
      <div className="grid grid-cols-[minmax(0,812fr)_minmax(0,476fr)] items-start gap-x-8 gap-y-6
        max-[760px]:flex max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-4 print:block">
        <div className="col-span-full flex items-end justify-between gap-6 pb-[5px] max-[760px]:order-1 max-[760px]:mt-1 max-[760px]:block max-[760px]:pb-0.5">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-3 max-[760px]:gap-[9px]">
              {zones.length > 0 && <span className={eyebrow}>{zones.join(" · ")}</span>}
              <span className="inline-flex min-h-7 items-center rounded-home-sm border border-home-outline-border px-[9px] text-xs font-semibold tracking-[.3px] max-[760px]:min-h-[26px] max-[760px]:px-2 max-[760px]:text-[11px]">
                {formatMtpe(code)}
              </span>
            </p>
            <h1 id="detalle-programa" tabIndex={-1} className="mt-[5px] text-balance text-[clamp(38px,3.62vw,52px)] font-normal leading-[1.05] tracking-[-1.8px] text-home-ink-body outline-none
              max-[760px]:text-[clamp(27px,8.21vw,36px)] max-[760px]:leading-[1.1] max-[760px]:tracking-[-1px]">{title}</h1>
          </div>
          <div className="flex flex-none translate-y-[5px] gap-[22px] max-[960px]:gap-2 max-[760px]:hidden print:hidden">
            <a href={reserveUrl ?? "#salidas"} {...(reserveUrl && { target: "_blank", rel: "noopener noreferrer" })}
              className={`${buttonOrange} min-h-[52px] w-[162px] px-1.5 text-base max-[960px]:w-auto max-[960px]:px-3 max-[960px]:text-sm`}>
              Reservar ahora{reserveUrl && <span className="sr-only"> (se abre en una pestaña nueva)</span>}
            </a>
            <ContactDialogButton title={title} code={code} contact={contact ?? {}}
              className={`inline-flex min-h-[52px] w-[162px] items-center justify-center rounded-home-md bg-home-blue px-1.5 text-base font-bold text-white transition-colors hover:bg-home-blue-hover
                motion-reduce:transition-none max-[960px]:w-auto max-[960px]:px-3 max-[960px]:text-sm ${focusRing}`} />
          </div>
        </div>
        <div className="grid min-w-0 content-start gap-5 max-[760px]:contents print:my-4 print:block">
          <div className="min-w-0 max-[760px]:order-0 print:hidden">
            <Gallery photos={photos} title={title} />
            <GalleryReel reel={program.reel} />
          </div>
          {(places.length > 0 || cities.length > 0) && (
            <div className={`${panel} px-5 pb-[15px] pt-[18px] max-[760px]:order-5 max-[760px]:px-4 max-[760px]:pb-3 max-[760px]:pt-3.5`}>
              {places.length > 0 && (
                <div className="flex items-center gap-5">
                  <span className={`${eyebrow} tracking-[1.2px] max-[760px]:hidden`}>Países</span>
                  <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 max-[760px]:gap-x-4">
                    {places.map(({ name, iso2, flagUrl }) => <CountryItem key={name} name={name} flag={safeHttpsUrl(flagUrl)} symbol={flagEmoji(iso2)} />)}
                  </ul>
                </div>
              )}
              {cities.length > 0 && (
                <p className={`${places.length ? "mt-3.5 max-[760px]:mt-[11px]" : ""} text-sm leading-[1.6] text-mt-secondary`}>
                  <strong className="text-home-ink-body">Ciudades:</strong> {cities.join(" - ")}
                </p>
              )}
            </div>
          )}
          <div className="min-w-0 max-[760px]:order-7">
            <ProgramActionBar code={code} title={title} shareUrl={shareUrl} downloads={downloads} showPendingActions={showPendingActions} />
          </div>
        </div>
        <div aria-label="Resumen del programa" role="group" className="grid min-w-0 content-start gap-4 max-[760px]:contents print:my-4 print:block print:space-y-3">
          <ul className="grid auto-cols-fr grid-flow-col gap-2 max-[760px]:order-2 max-[760px]:gap-1.5">
            {stats.map(([value, label, Icon]) => (
              <li key={label} className="flex min-h-[86px] flex-col items-center justify-center gap-1 rounded-home-card bg-home-outline-hover px-0.5 py-2 max-[760px]:min-h-[55px] max-[760px]:gap-px max-[760px]:py-[7px]">
                <Icon aria-hidden="true" size={20} strokeWidth={1.75} className="text-home-navy max-[760px]:hidden" />
                <strong className="text-lg leading-[22px] text-home-ink tabular-nums">{value}</strong><span className="text-xs font-semibold text-home-navy">{label}</span>
              </li>
            ))}
          </ul>
          <div className={`${panel} grid min-h-[122px] content-center px-[22px] py-[18px] max-[760px]:order-3 max-[760px]:min-h-[102px] max-[760px]:px-[18px] max-[760px]:py-3`}>
            <span className="text-[13px] leading-4 text-home-catalog-muted">
              {fromPrice === null ? "Tarifa" : "Desde"}
              {fromPrice !== null && previous !== null && previous > fromPrice && (
                <del className="ms-2 tabular-nums"><span className="sr-only">Precio anterior </span>{formatUsd(previous)}</del>
              )}
            </span>
            <strong className="mb-[5px] text-[40px] leading-[1.1] tracking-[-1.25px] text-home-ink tabular-nums max-[760px]:mb-1 max-[760px]:text-[34px]">
              {fromPrice === null ? "Consultar" : <><span className="sr-only">Precio vigente </span>{formatUsd(fromPrice)}</>}
            </strong>
            {fromPrice !== null && <span className="text-[13px] leading-4 text-home-catalog-muted">Por persona en habitación doble</span>}
          </div>
          {(flightTitle || program.airRoute?.trim()) && (
            <div className={`${panel} grid min-h-[134px] grid-cols-[40px_minmax(0,1fr)] justify-items-start gap-x-3 gap-y-4 px-[22px] pb-[15px] pt-[18px]
              max-[760px]:order-4 max-[760px]:min-h-[70px] max-[760px]:grid-cols-[40px_minmax(0,1fr)_auto] max-[760px]:items-center max-[760px]:gap-2 max-[760px]:p-3`}>
              <span className="grid size-10 place-items-center rounded-home-card bg-home-outline-hover text-home-navy">
                <Plane aria-hidden="true" size={20} strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                {flightTitle && <strong className="text-[15px] text-home-ink">{flightTitle}</strong>}
                {program.airRoute?.trim() && <p className="mt-[3px] text-xs leading-[15px] text-home-catalog-muted">{program.airRoute}</p>}
              </div>
              {carriers.length > 0 && (
                <div className={`col-start-2 flex flex-wrap gap-2 ${carriers.length > 1 ? "max-[760px]:col-span-2" : "max-[760px]:col-start-auto max-[760px]:justify-end"}`}>
                  {carriers.map((airline) => <AirlineLogo key={airline.name} {...airline} />)}
                </div>
              )}
            </div>
          )}
          <div className="min-w-0 max-[760px]:order-6 print:hidden"><DepartureDateSummary departures={departures} /></div>
        </div>
      </div>
    </section>
  );
}

function Breadcrumbs({ zone, title }: { zone?: string; title: string }) {
  const crumb = `inline-flex min-h-11 items-center rounded-home-sm text-home-blue hover:underline hover:underline-offset-3 ${focusRing}`;
  const chevron = <ChevronRight aria-hidden="true" size={14} className="me-1.5 text-home-catalog-muted max-[760px]:hidden" />;
  return (
    <nav aria-label="Ruta de navegación" className="mb-2.5 max-[760px]:mb-0 max-[760px]:min-h-[52px] print:hidden">
      <ol className="flex flex-wrap items-center gap-x-1.5 text-[13px] font-medium leading-4">
        <li className="max-[760px]:hidden"><Link href="/" className={crumb}>Inicio</Link></li>
        <li className="flex items-center">{chevron}
          <Link href="/#catalogo" className={`${crumb} gap-1`}><ChevronLeft aria-hidden="true" size={16} className="hidden max-[760px]:block" />Bloqueos</Link>
        </li>
        {zone && <li className="flex items-center text-home-ink-body max-[760px]:text-home-catalog-muted">
          {chevron}<span aria-hidden="true" className="me-1.5 hidden max-[760px]:inline">/</span>{zone}
        </li>}
        <li aria-current="page" className="flex items-center font-semibold max-[760px]:hidden">{chevron}{title}</li>
      </ol>
    </nav>
  );
}

function CountryItem({ name, flag, symbol }: { name: string; flag: string | null; symbol: string | null }) {
  return (
    <li className="flex items-center gap-2 text-sm font-semibold text-home-ink-body max-[760px]:gap-[7px] max-[760px]:text-[13px]">
      {flag ? <Image src={flag} alt="" width={22} height={16} unoptimized className="h-4 w-[22px] rounded-[2px] object-cover" />
        : symbol && <span aria-hidden="true" className="text-base leading-none">{symbol}</span>}{name}
    </li>
  );
}

function AirlineLogo({ name, logoUrl, logoBg }: DetailAirline) {
  const logo = safeHttpsUrl(logoUrl);
  return (
    <span style={logoBg && colorHex.test(logoBg) ? { backgroundColor: logoBg } : undefined}
      className="grid min-h-[42px] place-items-center rounded-home-md border border-home-outline-border bg-home-bg px-[9px] py-[5px] max-[760px]:min-h-[38px] max-[760px]:p-1.5">
      {logo ? <Image src={logo} alt={name} width={105} height={28} unoptimized className="h-7 w-[105px] object-contain max-[760px]:w-[86px] max-[370px]:w-[73px]" />
        : <span className="text-xs font-bold text-home-navy">{name}</span>}
    </span>
  );
}
