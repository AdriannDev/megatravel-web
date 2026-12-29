import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatShortDate, formatUsd, safeHttpsUrl, whatsappQuoteUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";
import type { CatalogView } from "../../lib/content/public-catalog-params";
import { PromotionLabel } from "../promo/promotion-label";
import { PromotionRibbon } from "../promo/promotion-ribbon";
import { CatalogIcon } from "./catalog-icons";

export type ProgramCardImage = {
  url: string;
  alt: string;
  width?: number;
  height?: number;
};

export type ProgramCardProps = {
  program: ProgramJson;
  departuresHref: string;
  detailHref: string;
  image?: ProgramCardImage | null;
  contentPortalUrl?: string | null;
  preload?: boolean;
  tourTarget?: boolean;
  variant?: "default" | "home";
  cardDeparture?: { offer: Departure; nextDate: string };
  view?: CatalogView;
  /** Home: agency WhatsApp number for «con un asesor»; without it the phrase stays as text. */
  whatsapp?: string | null;
};

const action = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 py-2 text-center font-semibold";
const link = `${action} hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus`;
const badge = "max-w-full rounded-lg border border-web-border bg-web-surface px-2 py-1 font-semibold";

export function ProgramCard({ program, departuresHref, detailHref, image, contentPortalUrl, preload, tourTarget, variant = "default", view = "tarjetas", whatsapp, cardDeparture }: ProgramCardProps) {
  const { departures, fromPrice } = program;
  const nextDate = fromPrice === null ? undefined : departures[0]?.date;
  const lowestDeparture = departures.find(({ priceDouble }) => priceDouble === fromPrice);
  const previousPrice = lowestDeparture?.pricePrevious ?? null;
  const lastSeats = departures.some(({ lastSeats }) => lastSeats);
  const bookingUrl = safeHttpsUrl(program.bookingUrl);
  const portalUrl = safeHttpsUrl(contentPortalUrl);
  const imageUrl = image && (/^\/(?![/\\])[^\s\\]*$/.test(image.url) ? image.url : safeHttpsUrl(image.url));

  if (variant === "home") {
    return <HomeProgramCard {...{ program, departuresHref, detailHref, preload, tourTarget, view, lowestDeparture, bookingUrl, portalUrl, lastSeats, whatsapp, cardDeparture }}
      image={image && imageUrl ? { ...image, url: imageUrl } : null} />;
  }

  const promotion = lowestDeparture?.promotion ?? departures.find(({ promotion }) => promotion)?.promotion;
  const [zone] = program.zones;
  const isCruise = program.cruiseLine !== null;

  return (
    <article className="min-w-0 rounded-lg border border-web-border bg-web-surface font-sans text-base text-web-ink wrap-anywhere">
      <div className="relative aspect-square overflow-hidden rounded-t-lg bg-web-surface">
        {image && imageUrl ? (
          <Image src={imageUrl} alt={image.alt} fill preload={preload}
            sizes="(min-width: 1280px) 320px, (min-width: 768px) 50vw, 100vw" className="object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center bg-web-brand text-web-on-brand">Sin imagen</span>
        )}
        <div className="absolute inset-0 flex flex-col items-start gap-2 p-2">
          <span className="mt-auto self-end rounded-full border border-web-on-brand bg-web-brand px-3 py-1 text-sm font-semibold text-web-on-brand">
            {program.days} días / {program.nights} noches
          </span>
        </div>
      </div>

      <div className="grid gap-4 p-4">
        <header className="grid gap-2">
          <div className="flex flex-wrap justify-between gap-x-2 text-sm font-semibold">
            {zone && <span className="text-web-muted">{zone}</span>}
            <span className="text-web-brand">{formatMtpe(program.code)}</span>
          </div>
          <h3 className="text-xl font-semibold">{program.title}</h3>
          {program.countries.length > 0 && (
            <p className="text-web-muted"><span className="font-semibold">Países</span> {program.countries.join(" · ")}</p>
          )}
          {program.cities.length > 0 && (
            <p className="text-web-muted"><span className="font-semibold">Ciudades</span> {program.cities.join(" · ")}</p>
          )}
          {nextDate && (
            <p className="flex flex-wrap justify-between gap-x-2 rounded-lg border border-web-border px-3 py-2 text-sm">
              <span>Próx. salida</span>
              <time dateTime={nextDate} className="font-semibold text-web-brand">{formatShortDate(nextDate)}</time>
            </p>
          )}
          {(promotion || lastSeats || isCruise) && (
            <ul className="flex flex-wrap gap-2 text-sm">
              {promotion && (
                <li className={`${badge} border-s-4`} style={/^#[\da-f]{6}$/i.test(promotion.color) ? { borderInlineStartColor: promotion.color } : undefined}>
                  {promotion.label}
                </li>
              )}
              {lastSeats && <li className={`${badge} text-web-warning`}>Últimos cupos</li>}
              {isCruise && <li className={`${badge} text-web-brand`}>Crucero</li>}
            </ul>
          )}
        </header>

        <div className="grid gap-1 border-t border-web-border pt-4">
          {fromPrice === null || !nextDate ? <p className="text-sm text-web-muted">Precio no disponible</p> : (
            <>
              <p className="text-sm text-web-muted">Desde</p>
              <p className="flex flex-wrap items-baseline gap-x-2">
                {previousPrice !== null && previousPrice > fromPrice && (
                  <del className="text-web-muted"><span className="sr-only">Precio anterior </span>{formatUsd(previousPrice)}</del>
                )}
                <strong className="text-xl font-semibold"><span className="sr-only">Precio vigente </span>{formatUsd(fromPrice)}</strong>
              </p>
              <p className="text-sm text-web-muted">Por persona en habitación doble</p>
            </>
          )}
        </div>

        <div className="grid gap-2">
          <div className="flex flex-wrap gap-2">
            {bookingUrl ? (
              <a className={`${link} grow bg-web-reserve text-web-on-reserve`} href={bookingUrl} target="_blank" rel="noopener noreferrer">
                Reservar<span className="sr-only">. Se abre en una pestaña nueva</span>
              </a>
            ) : (
              <Link className={`${link} grow border border-web-border text-web-muted`} href={departuresHref}>Reservar</Link>
            )}
            <Link className={`${link} grow bg-web-brand text-web-on-brand`} href={detailHref}>Ver más información</Link>
          </div>
          {portalUrl ? (
            <a className={`${link} justify-self-center text-web-brand`} href={portalUrl} target="_blank" rel="noopener noreferrer">
              Descargar descriptivo<span className="sr-only">. Se abre en una pestaña nueva</span>
            </a>
          ) : (
            <Link className={`${link} justify-self-center text-web-brand`} href={`${detailHref}#descriptivo`}>Descargar descriptivo</Link>
          )}
        </div>
      </div>
    </article>
  );
}

type Departure = ProgramJson["departures"][number];

// Prototype card (operaciones-next home.tsx:16-78, home.css:110-204). Sizes are the desktop ones; <= 480 px enlarges them like the
// prototype, and 481-760 px keeps the desktop sizes instead of the prototype's 6.5 px text (spec 017 §2).
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2";
const button = `inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[6px] px-[5px] py-[7px] text-center text-[12px] leading-[1.4] font-bold text-balance transition-colors duration-150 motion-reduce:transition-none max-[480px]:text-[13px] ${focus}`;

function LastSeats({ flash }: { flash: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2.5 px-3 py-2.5 ${flash ? "bg-white/16 text-white" : "bg-home-last-seats-bg text-home-last-seats-ink"}`}>
      <CatalogIcon name="flame" size={22} strokeWidth={1.8} fill="currentColor" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <strong className="text-[13px] leading-[1.35] font-extrabold tracking-[0.03em] uppercase">¡Últimos cupos!</strong>
        <span className={`text-[11px] leading-[1.5] ${flash ? "text-white" : "text-home-last-seats-copy"}`}>Disponibilidad limitada · sujeta a confirmación</span>
      </span>
    </div>
  );
}

function HomeProgramCard({ program, departuresHref, detailHref, image, preload, tourTarget, view, lowestDeparture, bookingUrl, portalUrl, lastSeats, whatsapp, cardDeparture }:
  Pick<ProgramCardProps, "program" | "departuresHref" | "detailHref" | "image" | "preload" | "tourTarget" | "view" | "whatsapp" | "cardDeparture"> & {
    lowestDeparture?: Departure;
    bookingUrl: string | null;
    portalUrl: string | null;
    lastSeats: boolean;
  }) {
  const offer = cardDeparture?.offer ?? lowestDeparture;
  const fromPrice = cardDeparture?.offer.priceDouble ?? program.fromPrice;
  const nextDate = cardDeparture?.nextDate ?? program.departures[0]?.date;
  const previousPrice = offer?.pricePrevious ?? null;
  const { cornerPromotion, newBadge } = program;
  const flash = cornerPromotion?.style === "flash_sale";
  const triple = cornerPromotion?.style === "triple_incentivo";
  const featured = flash || triple;
  const ribbon = <PromotionRibbon cornerPromotion={cornerPromotion} newBadge={newBadge} />;
  const list = view === "lista";
  const code = formatMtpe(program.code);
  const duration = `${program.days} días / ${program.nights} noches`;
  const condition = offer?.priceCondition || "Por persona en habitación doble";
  const advisorHref = whatsappQuoteUrl(whatsapp, `Hola, quiero consultar la disponibilidad de ${program.title} (${code}).`);
  const newTab = <span className="sr-only">. Se abre en una pestaña nueva</span>;
  const external = { target: "_blank", rel: "noopener noreferrer" };
  const tone = (plain: string, highlight = "text-white") => (featured ? highlight : plain);
  const durationClass = triple ? "bg-promo-mint text-promo-ink shadow-promo-duration"
    : flash ? "bg-home-flash-highlight text-home-ink" : list ? "bg-home-date-bg text-home-blue" : "bg-home-blue text-white";

  const media = (
    <div className={`relative aspect-square bg-home-media ${list ? "self-start" : ""} ${list && (featured || newBadge) ? "@container" : ""}`}>
      {image ? (
        // Next Image enables its alt text on error, which lets CSS reveal the branded fallback.
        <div className="absolute inset-0 overflow-hidden before:absolute before:inset-0 before:z-10 before:hidden before:place-items-center before:bg-home-navy before:text-white has-[img:not([style*=transparent])]:before:grid has-[img:not([style*=transparent])]:before:content-['Sin_imagen'] @max-[175px]:before:pt-16 @max-[175px]:before:pl-8 @max-[175px]:before:text-xs">
          <Image src={image.url} alt={image.alt} fill preload={preload}
            sizes={list ? "(max-width: 530px) 28vw, 240px" : "(min-width: 1281px) 330px, (min-width: 961px) 28vw, (min-width: 531px) 45vw, 100vw"}
            className="object-cover object-[center_38%]" />
        </div>
      ) : (
        <span className="absolute inset-0 grid place-items-center @max-[175px]:pt-16 @max-[175px]:pl-8 @max-[175px]:text-xs bg-home-navy text-white">Sin imagen</span>
      )}
      {!featured && newBadge && ribbon}
      {!list && <p className={`absolute right-[15px] bottom-0 z-[2] max-w-[calc(100%-30px)] translate-y-1/2 truncate rounded-[5px] px-2.5 py-1 text-center text-[10.5px] leading-[1.3] font-[750] tracking-[0.04em] uppercase max-[480px]:right-[18px] max-[480px]:px-[11px] max-[480px]:py-[5px] max-[480px]:text-[11.5px] ${durationClass}`}>{duration}</p>}
    </div>
  );

  const bodyPromotions = program.cardPromotions.filter(({ id }) => id !== cornerPromotion?.id);
  const labels = bodyPromotions.length > 0 && (
    <div className="my-1.5 flex flex-wrap items-center gap-[5px]">
      {bodyPromotions.map(({ id, design, label }) => (
        <PromotionLabel key={id} design={design} cardStyle={cornerPromotion?.style}>{label}</PromotionLabel>
      ))}
    </div>
  );
  const info = (
    <div className={`flex min-w-0 flex-1 flex-col ${list
      ? "max-[530px]:p-2.5"
      : `justify-between px-3.5 max-[1140px]:px-2.5 max-[1140px]:pt-2.5 max-[530px]:px-[13px] max-[530px]:pt-[13px] ${lastSeats ? "pt-3.5" : "pt-[18px]"}`}`}>
      <div className={`flex items-start gap-[7px] text-[9px] font-[750] tracking-[1.25px] uppercase max-[480px]:text-[10px] max-[480px]:tracking-[1px] ${tone("text-home-muted")} ${
        list ? "flex-wrap items-center justify-start" : "justify-between"}`}>
        <span className="min-w-0">{program.zones.join(" · ") || program.destination}</span>
        <span className={`shrink-0 text-[10px] font-normal tracking-normal max-[480px]:text-[11px] ${tone("text-home-navy")}`}>{code}</span>
        {list && <span className={`rounded-[4px] px-1.5 py-0.5 text-[10px] tracking-normal ${durationClass}`}>{duration}</span>}
      </div>
      {!list && labels}
      <h3 className={`mt-1.5 mb-[7px] ${triple ? "text-[19px]" : "text-[17px] max-[480px]:text-[18px]"} leading-[1.35] font-[750] tracking-[-0.4px] wrap-anywhere max-[480px]:tracking-[-0.45px] ${tone("text-home-ink")}`}>{program.title}</h3>
      {list && labels}
      <dl className={`mb-[9px] flex flex-wrap gap-x-3 gap-y-[3px] text-[11px] max-[480px]:text-[12px] ${list ? "mt-auto justify-start" : "justify-between"} ${tone("text-home-muted")}`}>
        <div className="inline-flex min-w-0 items-center gap-1">
          <dt className="inline-flex"><CatalogIcon name="plane" size={13} /><span className="sr-only">Origen</span></dt><dd>{program.origin || "Por confirmar"}</dd>
        </div>
        {program.destination && <div className="inline-flex min-w-0 items-center gap-1">
          <dt className="inline-flex"><CatalogIcon name="pin" size={13} /><span className="sr-only">Destino</span></dt><dd>{program.destination}</dd>
        </div>}
      </dl>
      {nextDate && (
        <p className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-[5px] text-[13px] ${list ? "self-start" : ""} ${triple ? "bg-promo-tint px-2.5 py-[9px] text-white" : flash ? "bg-black/15 p-2 text-white" : "bg-home-date-bg p-2 text-home-navy"}`}>
          <CatalogIcon name="calendar" size={15} className={tone("text-home-blue")} />
          <span className="font-extrabold tracking-[0.04em]">Próxima salida</span>
          <time dateTime={nextDate}>{formatShortDate(nextDate)}</time>
        </p>
      )}
      <p className={`mt-[9px] text-[11px] leading-[1.5] max-[480px]:text-[12px] ${tone("text-home-muted")}`}>
        Consulta disponibilidad {advisorHref ? (
          <a href={advisorHref} {...external}
            className={`relative underline underline-offset-2 after:absolute after:-inset-x-1 after:-inset-y-[15px] after:content-[''] ${triple ? "text-white hover:text-promo-mint focus-visible:outline-white" : flash ? "text-white hover:text-home-flash-highlight focus-visible:outline-white" : "text-home-ink hover:text-home-blue focus-visible:outline-home-blue"} ${focus}`}>
            con un asesor{newTab}</a>
        ) : <span className={tone("text-home-ink")}>con un asesor</span>}.
      </p>
    </div>
  );

  const tripleButton = "bg-white text-promo-ink hover:bg-promo-hover hover:shadow-promo-button focus-visible:outline-white active:bg-promo-active";
  const reserveClass = `${button} ${triple ? tripleButton : flash ? "bg-home-flash-highlight text-home-ink hover:bg-home-flash-highlight-hover" : "bg-home-orange text-home-reserve-ink hover:bg-home-orange-hover"}`;
  const detailClass = `${button} ${triple ? tripleButton : flash ? "bg-home-promo-bg text-home-promo-ink hover:bg-home-promo-border" : "bg-home-blue text-white hover:bg-home-blue-hover"}`;
  const descriptionClass = `inline-flex min-h-11 max-w-full items-center gap-[5px] self-center px-[5px] pt-[9px] pb-px text-center text-[13px] font-[650] hover:underline max-[480px]:text-[14px] ${
    triple ? "text-white hover:text-promo-mint focus-visible:outline-white" : flash ? "text-white focus-visible:outline-white" : "text-home-blue focus-visible:outline-home-blue"} ${focus}`;
  const booking = (
    <div className={`flex min-w-0 flex-col ${list
      ? `border-l pl-3.5 max-[530px]:col-span-full max-[530px]:border-t max-[530px]:border-l-0 max-[530px]:p-2.5 ${featured ? "border-white/35" : "border-home-border"}`
      : "px-3.5 pb-3.5 max-[1140px]:px-2.5 max-[1140px]:pb-2.5 max-[530px]:px-[13px] max-[530px]:pb-[13px]"}`}>
      {fromPrice === null || !nextDate ? <p className={`my-2.5 text-sm ${tone("text-home-muted")}`}>Precio no disponible</p> : (
        <div data-tour={tourTarget ? "price" : undefined} className={`flex flex-wrap items-end justify-between gap-x-[7px] text-[10px] max-[480px]:text-[11px] ${list ? "mb-2.5" : "my-2.5"} ${tone("text-home-muted")}`}>
          <p className="min-w-0">
            <small className="block text-[length:inherit]">Desde</small>
            <strong className={`text-[26px] leading-[1.2] font-[750] tracking-[-0.7px] whitespace-nowrap max-[480px]:text-[29px] ${tone("text-home-ink")}`}>{formatUsd(fromPrice)}</strong>
            {previousPrice !== null && previousPrice > fromPrice && (
              <del className={`ml-1.5 whitespace-nowrap ${tone("text-home-muted", triple ? "text-promo-mint" : "text-home-flash-highlight")}`}><span className="sr-only">Precio anterior: </span>{formatUsd(previousPrice)}</del>
            )}
          </p>
          <span title={condition} className={previousPrice !== null && previousPrice > fromPrice || list
            ? "mt-0.5 min-w-0 basis-full truncate" : "ml-auto max-w-[105px] text-right"}>{condition}</span>
        </div>
      )}
      <div data-tour={tourTarget ? "actions" : undefined} className={list ? "flex flex-col" : "mt-auto flex flex-col"}>
        <div className={`grid gap-[7px] ${list ? "grid-cols-1 max-[530px]:grid-cols-2" : "grid-cols-2"}`}>
          {bookingUrl ? (
            <a className={reserveClass} href={bookingUrl} {...external}>Reservar{newTab}</a>
          ) : (
            <Link className={reserveClass} href={departuresHref}>Reservar</Link>
          )}
          <Link className={detailClass} href={detailHref}>Ver más información</Link>
        </div>
        {portalUrl ? (
          <a className={descriptionClass} href={portalUrl} {...external}><CatalogIcon name="file" size={15} />Descargar descriptivo{newTab}</a>
        ) : (
          <Link className={descriptionClass} href={`${detailHref}#descriptivo`}><CatalogIcon name="file" size={15} />Descargar descriptivo</Link>
        )}
      </div>
    </div>
  );

  const surface = flash
    ? "border border-home-flash-to bg-[linear-gradient(125deg,var(--color-home-flash-from)_0%,var(--color-home-flash-from)_65%,var(--color-home-flash-to)_100%)] text-white shadow-(--shadow-home-flash)"
    : triple
      ? "bg-[linear-gradient(130deg,var(--color-promo-blue-from),var(--color-promo-blue)_32%_68%,var(--color-promo-blue-to))] text-white shadow-promo-blue hover:shadow-promo-blue-hover"
      : "border border-home-border bg-home-surface text-home-ink";
  const article = `relative min-w-0 overflow-clip rounded-(--radius-home-lg) font-home ${surface}`;

  if (list) {
    return (
      <article data-tour={tourTarget ? "card" : undefined} className={`${article} grid grid-cols-[minmax(105px,24%)_minmax(0,1fr)] ${featured || newBadge ? "max-[530px]:grid-cols-[minmax(106px,28%)_minmax(0,1fr)]" : "max-[530px]:grid-cols-[minmax(72px,28%)_minmax(0,1fr)]"}`}>
        {featured && ribbon}
        {media}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(174px,29%)] items-center gap-4 p-[15px] max-[530px]:contents">
          <div className="flex min-w-0 flex-col gap-0">
            {info}
            {lastSeats && <div className="mt-2.5 max-[530px]:mx-2.5 max-[530px]:mb-2.5"><LastSeats flash={flash} /></div>}
          </div>
          {booking}
        </div>
      </article>
    );
  }

  return (
    <article className={`${article} row-span-2 grid grid-rows-subgrid gap-y-0 [&>[data-long]]:absolute [&>[data-long]]:top-0`}>
      {featured && ribbon}
      <div data-tour={tourTarget ? "card" : undefined} className="flex min-w-0 flex-col">
        {media}
        {lastSeats && <div className="mt-3"><LastSeats flash={flash} /></div>}
        {info}
      </div>
      {booking}
    </article>
  );
}
