import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatShortDate, formatUsd, safeHttpsUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";
import type { CatalogView } from "../../lib/content/public-catalog-params";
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
  preload?: boolean;
  variant?: "default" | "home";
  view?: CatalogView;
  /** Home demo catalog (HOME_DEMO_CATALOG): every action stays on the page and the code reads «MTPE DEMO-n». */
  demo?: boolean;
};

const action = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 py-2 text-center font-semibold";
const link = `${action} hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus`;
const badge = "max-w-full rounded-lg border border-web-border bg-web-surface px-2 py-1 font-semibold";

export function ProgramCard({ program, departuresHref, detailHref, image, preload, variant = "default", view = "tarjetas", demo }: ProgramCardProps) {
  const { departures, fromPrice } = program;
  const nextDate = fromPrice === null ? undefined : departures[0]?.date;
  const lowestDeparture = departures.find(({ priceDouble }) => priceDouble === fromPrice);
  const previousPrice = lowestDeparture?.pricePrevious ?? null;
  const lastSeats = departures.some(({ lastSeats }) => lastSeats);
  const bookingUrl = safeHttpsUrl(program.meganetUrl);
  const imageUrl = image && (/^\/(?![/\\])[^\s\\]*$/.test(image.url) ? image.url : safeHttpsUrl(image.url));

  if (variant === "home") {
    return <HomeProgramCard {...{ program, departuresHref, preload, view, lowestDeparture, bookingUrl, lastSeats, demo }}
      image={image && imageUrl ? { ...image, url: imageUrl } : null} />;
  }

  const promotion = lowestDeparture?.promotion ?? departures.find(({ promotion }) => promotion)?.promotion;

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
          {program.featuredLabel && (
            <span className="rounded-lg bg-web-reserve px-2 py-1 text-sm font-semibold text-web-on-reserve">
              {program.featuredLabel}
            </span>
          )}
          <span className="mt-auto self-end rounded-full border border-web-on-brand bg-web-brand px-3 py-1 text-sm font-semibold text-web-on-brand">
            {program.days} días / {program.nights} noches
          </span>
        </div>
      </div>

      <div className="grid gap-4 p-4">
        <header className="grid gap-2">
          <div className="flex flex-wrap justify-between gap-x-2 text-sm font-semibold">
            {program.zone && <span className="text-web-muted">{program.zone}</span>}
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
          {(promotion || lastSeats || program.isCruise) && (
            <ul className="flex flex-wrap gap-2 text-sm">
              {promotion && (
                <li className={`${badge} border-s-4`} style={/^#[\da-f]{6}$/i.test(promotion.color) ? { borderInlineStartColor: promotion.color } : undefined}>
                  {promotion.label}
                </li>
              )}
              {lastSeats && <li className={`${badge} text-web-warning`}>Últimas plazas</li>}
              {program.isCruise && <li className={`${badge} text-web-brand`}>Crucero</li>}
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
          <div className="flex flex-wrap items-start gap-2">
            {bookingUrl ? (
              <a className={`${link} grow bg-web-reserve text-web-on-reserve`} href={bookingUrl} target="_blank" rel="noopener noreferrer">
                Reservar<span className="sr-only">. Se abre en una pestaña nueva</span>
              </a>
            ) : (
              <div className="grow text-center text-web-muted">
                <button className={`${action} w-full border border-web-border`} type="button" disabled>Reservar</button>
                <p className="mt-1 text-sm">Reserva no disponible</p>
              </div>
            )}
            <Link className={`${link} grow bg-web-brand text-web-on-brand`} href={departuresHref}>Ver salidas</Link>
          </div>
          <Link className={`${link} justify-self-center text-web-brand`} href={detailHref}>Ver descriptivo</Link>
        </div>
      </div>
    </article>
  );
}

type Departure = ProgramJson["departures"][number];
type Promotion = NonNullable<Departure["promotion"]>;

function luminance(hex: string) {
  const channels = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

// Keep the ribbon color even when neither home text token reaches AA over it alone.
function ribbonText(color: string) {
  const background = luminance(color) + 0.05;
  if (1.05 / background >= 4.5) return "text-home-surface";
  if (background / (luminance("#051d2e") + 0.05) >= 4.5) return "text-home-ink";
  return "rounded-(--radius-home-sm) bg-home-ink px-1 text-home-surface";
}

// Reference catalog (bloqueosweb package-card.css, flash-sale.css, catalog-view.css): desktop sizes, then <= 480 px.
const homeAction = "inline-flex min-h-11 min-w-11 items-center rounded-(--radius-home-sm) px-3 py-[9px] text-center text-[12px] leading-[1.4] font-bold transition-[background-color,box-shadow,transform] duration-[180ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-ink max-[480px]:px-[15px] max-[480px]:text-[13px]";
const diagonal = "pointer-events-none absolute top-9 left-9 flex -translate-x-1/2 -translate-y-1/2 -rotate-45 items-center justify-center overflow-hidden text-center font-extrabold tracking-[0.04em] uppercase shadow-[0_2px_8px_#051d2e40] isolate [text-shadow:none] after:absolute after:inset-0 after:-z-10 after:translate-x-[-140%] after:bg-[linear-gradient(90deg,transparent_20%,#ffffff80_50%,transparent_80%)] motion-safe:after:animate-home-ribbon-shine";
const newBadgeSize = (label: string) => (label.length <= 8 ? "text-[10px]" : label.length <= 14 ? "text-[8.5px]" : "text-[7.5px]");

/** Flash Sale ribbon or «Nuevo» badge, crossing the top left corner of the card. */
function CornerRibbon({ flash, label }: { flash: boolean; label: string }) {
  return flash ? (
    <span className={`${diagonal} z-[4] min-h-[30px] w-[180px] bg-home-flash-highlight px-[30px] py-1.5 text-[12px] leading-[1.3] whitespace-nowrap text-home-ink`}>{label}</span>
  ) : (
    <span className={`${diagonal} z-[3] min-h-[22px] w-[150px] bg-home-new-bg py-0.5 leading-[1.1] text-home-new-ink ${newBadgeSize(label)}`}>
      <span className="max-w-[68px] wrap-anywhere">{label}</span>
    </span>
  );
}

function PromotionLabels({ promotions, flash }: { promotions: [string, Promotion][]; flash: boolean }) {
  if (!promotions.length) return null;
  return (
    <ul className="mb-[7px] flex flex-wrap gap-[5px] text-[10px] leading-[1.4] font-[650] max-[480px]:text-[11px]">
      {promotions.map(([key, promotion]) => promotion.style === "cinta" && /^#[\da-f]{6}$/i.test(promotion.color) ? (
        <li key={key} className="max-w-full rounded-s-[3px] py-[3px] ps-1.5 pe-3 [clip-path:polygon(0_0,100%_0,calc(100%-0.375rem)_50%,100%_100%,0_100%)]"
          style={{ backgroundColor: promotion.color }}><span className={ribbonText(promotion.color)}>{promotion.label}</span></li>
      ) : (
        <li key={key} className={`max-w-full rounded-[3px] px-1.5 py-[3px] ${flash
          ? "bg-white/16 text-white" : "border border-home-promo-border bg-home-promo-bg text-home-promo-ink"}`}>{promotion.label}</li>
      ))}
    </ul>
  );
}

function LastSeats({ flash, list }: { flash: boolean; list: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${list ? "self-stretch px-3 py-2.5" : "px-3 py-[11px] max-[480px]:gap-3 max-[480px]:p-3"} ${
      flash ? "bg-white/16 text-white" : "bg-home-last-seats-bg text-home-last-seats-ink"}`}>
      <span className={`grid shrink-0 place-items-center ${list ? "size-8" : "size-[34px] max-[480px]:size-9"}`}>
        <CatalogIcon name="flame" size={list ? 21 : 30} strokeWidth={1.8} fill="currentColor" />
      </span>
      <span className="flex min-w-0 flex-col gap-[3px]">
        <strong className={`leading-[1.35] font-extrabold tracking-[0.03em] uppercase ${list ? "text-[13px]" : "text-[15px] max-[480px]:text-[14px]"}`}>¡Últimas plazas!</strong>
        <span className={`text-[11px] leading-[1.5] wrap-anywhere ${flash ? "text-white" : "text-home-last-seats-copy"}`}>Disponibilidad limitada · sujeta a confirmación</span>
      </span>
    </div>
  );
}

function HomeProgramCard({ program, departuresHref, image, preload, view, lowestDeparture, bookingUrl, lastSeats, demo }:
  Pick<ProgramCardProps, "program" | "departuresHref" | "image" | "preload" | "view" | "demo"> & {
    lowestDeparture?: Departure;
    bookingUrl: string | null;
    lastSeats: boolean;
  }) {
  const { departures, fromPrice, newBadge } = program;
  const nextDate = departures[0]?.date;
  const previousPrice = lowestDeparture?.pricePrevious ?? null;
  const descriptionUrl = demo ? departuresHref : safeHttpsUrl(program.cafeUrl);
  const promotions = new Map<string, Promotion>();
  for (const promotion of [lowestDeparture?.promotion, ...departures.map(({ promotion }) => promotion)]) {
    if (promotion) promotions.set(JSON.stringify([promotion.label, promotion.style, promotion.color]), promotion);
  }
  const flash = [...promotions.values()].find(({ style }) => style === "flash_sale");
  const otherPromotions = [...promotions].filter(([, { style }]) => style !== "flash_sale");
  const badge = !flash && newBadge ? newBadge.label.trim() || "NUEVO" : null;
  const list = view === "lista";
  const destination = program.cities[0] ?? program.countries[0];
  const muted = (color: string) => (flash ? "text-white" : color);
  const duration = `${program.days} días / ${program.nights} noches`;
  const external = demo ? {} : { target: "_blank", rel: "noopener noreferrer" };
  const newTab = !demo && <span className="sr-only">. Se abre en una pestaña nueva</span>;
  const bookingHref = demo ? departuresHref : bookingUrl;

  const artwork = image ? (
    // Next Image enables its alt text on error, which lets CSS reveal the branded fallback.
    <div className="absolute inset-0 before:absolute before:inset-0 before:z-10 before:hidden before:place-items-center before:bg-home-navy before:text-white has-[img:not([style*=transparent])]:before:grid has-[img:not([style*=transparent])]:before:content-['Sin_imagen']">
      <Image src={image.url} alt={image.alt} fill preload={preload}
        sizes={list ? "232px" : "(min-width: 1400px) 320px, (min-width: 1101px) 25vw, (min-width: 481px) 50vw, 100vw"}
        className="object-cover" />
    </div>
  ) : (
    <span className="absolute inset-0 grid place-items-center bg-home-navy text-white">Sin imagen</span>
  );
  const meta = (
    <>
      <span className={`text-[9px] font-[750] uppercase ${list ? "tracking-[0.08em]" : "tracking-[1.25px] max-[480px]:text-[10px] max-[480px]:tracking-[1px]"} ${muted("text-home-region")}`}>{program.zone}</span>
      <span className={`text-[10px] whitespace-nowrap ${list ? "" : "max-[480px]:text-[11px]"} ${muted("text-home-code")}`}>{demo ? `MTPE DEMO-${String(program.code).padStart(2, "0")}` : formatMtpe(program.code)}</span>
    </>
  );
  const title = <h3 className={list
    ? "text-[16px] leading-[1.3] font-[750] wrap-anywhere"
    : `mb-2.5 leading-[1.35] font-[750] max-[480px]:min-h-0 ${flash ? "text-[19px]" : "min-h-[46px] text-[17px] tracking-[-0.4px] max-[480px]:text-[18px] max-[480px]:tracking-[-0.45px]"}`
  }>{program.title}</h3>;
  const route = (
    <div className={`flex flex-wrap items-center gap-2 ${list ? "w-full gap-3.5 text-[11px] leading-[1.4]" : "mb-[11px] justify-between text-[11px] max-[480px]:text-[12px]"} ${muted(list ? "text-home-route-list" : "text-home-route")}`}>
      <span className="inline-flex min-w-0 items-center gap-1"><CatalogIcon name="plane" size={13} className={muted("text-home-route-icon")} />Desde Lima</span>
      {destination && <span className={`inline-flex min-w-0 items-center gap-1 ${list ? "" : "ml-auto justify-end text-right"}`}>
        <CatalogIcon name="pin" size={14} className={muted("text-home-route-icon")} />{destination}</span>}
    </div>
  );
  const departure = nextDate && (
    <p className={`flex flex-wrap items-center gap-x-[9px] gap-y-[5px] text-[13px] ${flash
      ? "self-stretch rounded-(--radius-home-sm) bg-white/16 px-2.5 py-[9px] text-white"
      : list ? "leading-[1.4] text-home-ink" : "border-y border-home-divider py-2.5 text-home-ink max-[480px]:py-[13px]"} ${list ? "" : "mt-auto"}`}>
      <span className="flex items-center gap-[5px]">
        <CatalogIcon name="calendar" size={15} className={flash ? "text-white" : "text-home-blue"} />
        <span className="font-extrabold tracking-[0.04em] uppercase">Salida:</span>
        <time dateTime={nextDate}>{formatShortDate(nextDate)}</time>
      </span>
    </p>
  );
  const seats = (
    <p className={`text-[10px] leading-[1.6] wrap-anywhere ${list ? "" : "pt-[11px]"} ${muted("text-home-muted")}`}>
      Consulta disponibilidad <span className={`font-semibold ${flash ? "text-white" : "text-home-navy"}`}>con un asesor</span>.
    </p>
  );
  const price = fromPrice === null || !nextDate ? <p className={`text-sm ${list ? "" : "my-[13px]"}`}>Precio no disponible</p> : (
    <div className={`flex min-w-0 gap-2 ${flash
      ? "flex-col items-start gap-1 max-[760px]:flex-row max-[760px]:flex-wrap max-[760px]:items-end max-[760px]:gap-x-2.5"
      : list ? "items-center justify-between gap-3.5 min-[761px]:@min-[621px]:flex-col min-[761px]:@min-[621px]:items-start"
        : "items-center justify-between max-[480px]:gap-3 min-[761px]:max-[1000px]:flex-col min-[761px]:max-[1000px]:items-start min-[761px]:max-[1000px]:gap-1.5"
    } ${list ? "col-span-full" : "my-[13px] max-[480px]:my-4"}`}>
      <div className="min-w-0">
        <p className={`mb-0.5 text-[10px] ${list ? "" : "max-[480px]:text-[11px]"} ${muted("text-home-price-from")}`}>Desde</p>
        <p className="flex min-w-0 flex-wrap items-end gap-x-[9px] gap-y-1">
          <strong className={`leading-[1.2] font-[750] tracking-[-0.7px] whitespace-nowrap ${flash ? "text-white" : "text-home-ink"} ${list ? "text-[22px]" : "text-[26px] max-[480px]:text-[29px] min-[761px]:max-[1000px]:text-[24px]"}`}>{formatUsd(fromPrice)}</strong>
          {previousPrice !== null && previousPrice > fromPrice && (
            <span className={`inline-flex flex-col items-start text-[14px] leading-[1.4] font-semibold whitespace-nowrap [text-shadow:none] ${flash ? "text-home-flash-highlight" : "text-home-muted"}`}>
              <span aria-hidden="true" className="text-[10px] leading-[1.2]">Antes</span>
              <del className="decoration-[1.5px]"><span className="sr-only">Precio anterior: </span>{formatUsd(previousPrice)}</del>
            </span>
          )}
        </p>
      </div>
      <p className={`text-[10px] wrap-anywhere ${flash
        ? "max-w-none text-left leading-[1.65] whitespace-nowrap text-white max-[760px]:leading-[1.4]"
        : list ? "max-w-[145px] text-right leading-[1.4] text-home-condition-list min-[761px]:@min-[621px]:text-left"
          : "max-w-[116px] text-right leading-[1.65] text-home-condition max-[480px]:max-w-[135px] min-[761px]:max-[1000px]:max-w-full min-[761px]:max-[1000px]:text-left"
      }`}>Por persona en habitación doble</p>
    </div>
  );
  const reserveTheme = flash
    ? "bg-home-flash-highlight text-home-ink hover:bg-home-flash-highlight-hover active:bg-home-flash-highlight-active"
    : "bg-home-orange text-white hover:bg-home-orange-hover active:bg-home-orange-active";
  const shape = list ? "justify-center gap-1.5" : "w-full justify-between";
  const actions = (
    <>
      {bookingHref ? (
        <a className={`${homeAction} ${shape} ${reserveTheme} [text-shadow:none] hover:-translate-y-px hover:shadow-[0_6px_16px_#ff742059] active:translate-y-0 active:shadow-none`} href={bookingHref} {...external}>
          <span>Reservar en Meganet{newTab}</span><CatalogIcon name="external" size={16} />
        </a>
      ) : (
        <div className="text-center text-sm">
          <button className={`${homeAction} ${shape} w-full bg-home-bg text-home-muted`} type="button" disabled>Reservar en Meganet</button>
          <p className="mt-1">Reserva no disponible</p>
        </div>
      )}
      <Link className={`${homeAction} ${shape} text-white [text-shadow:none] ${flash
        ? "bg-home-navy hover:bg-home-navy-hover active:bg-home-navy-dark"
        : "bg-home-blue hover:bg-home-blue-hover active:bg-home-navy"
      }`} href={departuresHref}>Ver salidas</Link>
      {descriptionUrl && (
        <a className={`${homeAction} justify-center gap-1.5 bg-transparent font-[650] underline-offset-3 hover:underline ${list ? "px-[3px]" : "text-[13px] max-[480px]:text-[14px]"} ${flash
          ? "text-white [text-shadow:none] hover:text-home-ink"
          : "text-home-blue hover:text-home-blue-hover active:text-home-navy"
        } ${list ? "col-span-full" : ""}`} href={descriptionUrl} {...external}>
          <CatalogIcon name="file" size={16} />Ver descriptivo{newTab}
        </a>
      )}
    </>
  );
  const surface = flash
    ? "bg-[linear-gradient(125deg,var(--color-home-flash-from)_0%,var(--color-home-flash-from)_65%,var(--color-home-flash-to)_100%)] text-white shadow-(--shadow-home-flash) [text-shadow:0_1px_2px_#b9440026] hover:shadow-(--shadow-home-flash-hover)"
    : "border border-home-border bg-home-surface text-home-ink shadow-(--shadow-home-card) hover:shadow-(--shadow-home-card-hover)";
  const article = `relative isolate min-w-0 overflow-hidden rounded-(--radius-home-card) font-home wrap-anywhere ${surface}`;

  if (list) {
    return (
      <article className={`${article} min-[761px]:@min-[621px]:grid min-[761px]:@min-[621px]:grid-cols-[clamp(180px,24cqw,232px)_minmax(0,1fr)] min-[761px]:@min-[621px]:items-stretch`}>
        {flash && <CornerRibbon flash label={flash.label} />}
        <div className={`relative hidden aspect-square w-full self-start overflow-hidden bg-home-media min-[761px]:@min-[621px]:block`}>
          {artwork}
          {badge && <CornerRibbon flash={false} label={badge} />}
        </div>
        <div className={`grid min-w-0 gap-3.5 px-4 py-[15px] ${flash ? `pt-[88px] min-[761px]:@min-[621px]:pt-3.5` : ""} min-[761px]:@min-[621px]:min-h-[clamp(180px,24cqw,232px)] min-[761px]:@min-[621px]:grid-cols-[minmax(0,1fr)_minmax(155px,205px)] min-[761px]:@min-[621px]:items-center min-[761px]:@min-[621px]:self-start min-[761px]:@min-[621px]:py-3.5`}>
          <div className="flex min-w-0 flex-col items-start gap-3.5">
            <div className="flex min-w-0 flex-wrap items-center gap-3.5">
              {meta}
              <span className={`inline-block rounded-[4px] px-[7px] py-1 text-[10px] leading-[1.2] font-[750] uppercase ${flash ? "bg-home-flash-highlight text-home-ink" : "bg-home-blue-soft text-home-blue"}`}>{duration}</span>
              {badge && <span className={`inline-block rounded-[4px] bg-home-new-bg px-[7px] py-1 text-[10px] leading-[1.2] font-[750] text-home-new-ink uppercase wrap-anywhere min-[761px]:@min-[621px]:hidden`}>{badge}</span>}
            </div>
            {title}
            {otherPromotions.length > 0 && <div className="[&>ul]:m-0 [&>ul]:gap-3.5"><PromotionLabels promotions={otherPromotions} flash={!!flash} /></div>}
            {route}
            {departure}
            {lastSeats && <LastSeats flash={!!flash} list />}
            {seats}
          </div>
          <div className={`grid min-w-0 grid-cols-2 items-center gap-3.5 @max-[350px]:grid-cols-1 min-[761px]:@min-[621px]:flex min-[761px]:@min-[621px]:flex-col min-[761px]:@min-[621px]:items-stretch`}>
            {price}
            {actions}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`${article} flex flex-col transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5`}>
      {(flash || badge) && <CornerRibbon flash={!!flash} label={flash ? flash.label : badge!} />}
      <div className="relative aspect-square overflow-hidden bg-home-surface">{artwork}</div>
      <div className="pointer-events-none relative z-[2] -mt-3 -mb-1 flex items-center justify-end px-[15px] min-[1500px]:px-[18px] max-[760px]:px-[11px] max-[480px]:-mt-[13px] max-[480px]:px-[18px]">
        <p className={`inline-block max-w-full truncate rounded-(--radius-home-sm) px-2.5 py-1 text-[10.5px] leading-[1.3] font-[750] tracking-[0.04em] uppercase shadow-[0_2px_6px_#051d2e26] [text-shadow:none] max-[480px]:px-[11px] max-[480px]:py-[5px] max-[480px]:text-[11.5px] ${
          flash ? "bg-home-flash-highlight text-home-ink" : "bg-home-blue text-white"}`}>{duration}</p>
      </div>
      {lastSeats && <LastSeats flash={!!flash} list={false} />}
      <div className="flex flex-1 flex-col px-[15px] pt-[15px] pb-2.5 min-[1500px]:px-[18px] min-[1500px]:pt-[18px] min-[1500px]:pb-[11px] max-[480px]:px-[18px] max-[480px]:pt-[18px] max-[480px]:pb-3">
        <div className="mb-[9px] flex items-center justify-between gap-1">{meta}</div>
        <PromotionLabels promotions={otherPromotions} flash={!!flash} />
        {title}
        {route}
        {departure}
        {seats}
        {price}
        <div className="grid gap-2">{actions}</div>
      </div>
    </article>
  );
}
