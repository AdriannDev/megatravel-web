import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatShortDate, formatUsd, safeHttpsUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";
import type { CatalogView } from "../../lib/content/public-catalog-params";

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
};

const action = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 py-2 text-center font-semibold";
const link = `${action} hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus`;
const badge = "max-w-full rounded-lg border border-web-border bg-web-surface px-2 py-1 font-semibold";

export function ProgramCard({ program, departuresHref, detailHref, image, preload, variant = "default", view = "tarjetas" }: ProgramCardProps) {
  const { departures, fromPrice } = program;
  const nextDate = fromPrice === null ? undefined : departures[0]?.date;
  const lowestDeparture = departures.find(({ priceDouble }) => priceDouble === fromPrice);
  const previousPrice = lowestDeparture?.pricePrevious ?? null;
  const lastSeats = departures.some(({ lastSeats }) => lastSeats);
  const bookingUrl = safeHttpsUrl(program.meganetUrl);
  const imageUrl = image && (/^\/(?![/\\])[^\s\\]*$/.test(image.url) ? image.url : safeHttpsUrl(image.url));

  if (variant === "home") {
    return <HomeProgramCard {...{ program, departuresHref, preload, view, lowestDeparture, bookingUrl, lastSeats }}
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

const homeAction = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-(--radius-home-md) px-3 py-2 text-center font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-ink";

function HomeProgramCard({ program, departuresHref, image, preload, view, lowestDeparture, bookingUrl, lastSeats }:
  Pick<ProgramCardProps, "program" | "departuresHref" | "image" | "preload" | "view"> & {
    lowestDeparture?: Departure;
    bookingUrl: string | null;
    lastSeats: boolean;
  }) {
  const { departures, fromPrice, newBadge } = program;
  const nextDate = departures[0]?.date;
  const previousPrice = lowestDeparture?.pricePrevious ?? null;
  const descriptionUrl = safeHttpsUrl(program.cafeUrl);
  const promotions = new Map<string, NonNullable<Departure["promotion"]>>();
  for (const promotion of [lowestDeparture?.promotion, ...departures.map(({ promotion }) => promotion)]) {
    if (promotion) promotions.set(JSON.stringify([promotion.label, promotion.style, promotion.color]), promotion);
  }
  const flash = [...promotions.values()].find(({ style }) => style === "flash_sale");
  const otherPromotions = [...promotions].filter(([, { style }]) => style !== "flash_sale");
  const ribbon = flash ? flash.label : newBadge && (newBadge.label.trim() || "NUEVO");
  const list = view === "lista";
  const reserveTheme = flash
    ? "bg-home-flash-highlight text-home-ink hover:bg-home-flash-highlight-hover active:bg-home-flash-highlight-active"
    : "bg-home-orange text-white hover:bg-home-orange-hover active:bg-home-orange-active";

  return (
    <article className={`grid min-w-0 content-start rounded-(--radius-home-card) border border-home-border font-home wrap-anywhere ${
      list ? "sm:grid-cols-[12rem_minmax(0,1fr)]" : ""
    } ${flash
      ? "bg-[linear-gradient(125deg,var(--color-home-flash-from)_0%,var(--color-home-flash-from)_65%,var(--color-home-flash-to)_100%)] text-white shadow-[var(--shadow-home-flash)]"
      : "bg-home-surface text-home-ink shadow-[var(--shadow-home-card)] hover:shadow-[var(--shadow-home-card-hover)]"
    }`}>
      <div className={list ? "min-w-0 sm:p-3 sm:pb-6" : "min-w-0"}>
        <div className="relative aspect-square">
          <div className={`absolute inset-0 overflow-hidden rounded-t-(--radius-home-card) bg-home-surface ${list ? "sm:rounded-(--radius-home-md)" : ""}`}>
            {image ? (
              // Next Image enables its alt text on error, which lets CSS reveal the branded fallback.
              <div className="absolute inset-0 before:absolute before:inset-0 before:z-10 before:hidden before:place-items-center before:bg-home-navy before:text-white has-[img:not([style*=transparent])]:before:grid has-[img:not([style*=transparent])]:before:content-['Sin_imagen']">
                <Image src={image.url} alt={image.alt} fill preload={preload}
                  sizes={list ? "(min-width: 640px) 168px, 100vw" : "(min-width: 1280px) 320px, (min-width: 768px) 50vw, 100vw"}
                  className="object-cover" />
              </div>
            ) : (
              <span className="absolute inset-0 grid place-items-center bg-home-navy text-white">Sin imagen</span>
            )}
            {ribbon && (
              <span className={`absolute inset-x-3 top-4 z-20 w-fit max-w-[calc(100%-1.5rem)] -rotate-6 px-3 py-1 text-center text-sm font-bold ${
                flash ? "bg-home-flash-highlight text-home-ink" : "bg-home-new-bg text-home-new-ink"
              }`}>{ribbon}</span>
            )}
          </div>
          <p className={`absolute inset-x-2 bottom-0 z-20 mx-auto w-fit max-w-[calc(100%-1rem)] translate-y-1/2 rounded-full px-3 py-1 text-center text-sm font-semibold ${
            flash ? "bg-home-flash-highlight text-home-ink" : "bg-home-blue text-white"
          }`}>{program.days} días / {program.nights} noches</p>
        </div>
      </div>

      <div className={`grid min-w-0 gap-3 p-4 pt-6 ${list ? "sm:pt-4" : ""}`}>
        <header className="grid gap-1">
          <div className="flex flex-wrap gap-x-2 text-sm font-semibold">
            <span className={flash ? "text-white" : "text-home-blue"}>{formatMtpe(program.code)}</span>
            {program.zone && <span>{program.zone}</span>}
          </div>
          <h3 className="text-xl font-bold">{program.title}</h3>
          {program.countries.length > 0 && <p className="text-sm">{program.countries.join(" · ")}</p>}
          {program.cities.length > 0 && <p className="text-sm">{program.cities.join(" · ")}</p>}
        </header>
        {nextDate && (
          <p className="text-sm">Próx. salida: <time dateTime={nextDate} className="font-semibold">{formatShortDate(nextDate)}</time></p>
        )}
        {otherPromotions.length > 0 && (
          <ul className="flex flex-wrap gap-2 text-sm font-semibold">
            {otherPromotions.map(([key, promotion]) => promotion.style === "cinta" && /^#[\da-f]{6}$/i.test(promotion.color) ? (
              <li key={key} className="max-w-full rounded-s-(--radius-home-sm) py-1 ps-2 pe-3 [clip-path:polygon(0_0,100%_0,calc(100%-0.375rem)_50%,100%_100%,0_100%)]"
                style={{ backgroundColor: promotion.color }}><span className={ribbonText(promotion.color)}>{promotion.label}</span></li>
            ) : (
              <li key={key} className="max-w-full rounded-(--radius-home-sm) border border-home-promo-border bg-home-promo-bg px-2 py-1 text-home-promo-ink">{promotion.label}</li>
            ))}
          </ul>
        )}
        {lastSeats && <p className="rounded-(--radius-home-sm) bg-home-last-seats-bg px-3 py-2 text-center text-sm font-bold text-home-last-seats-ink">¡Últimas plazas!</p>}

        <div className={`grid gap-1 border-t pt-3 ${flash ? "border-white" : "border-home-border"}`}>
          {fromPrice === null || !nextDate ? <p className="text-sm">Precio no disponible</p> : (
            <>
              <p className="text-sm">Desde</p>
              <p className="flex flex-wrap items-baseline gap-x-2">
                {previousPrice !== null && previousPrice > fromPrice && (
                  <span className={flash ? "text-home-flash-highlight" : "text-home-muted"}>
                    <span aria-hidden="true">Antes </span>
                    <del><span className="sr-only">Precio anterior: </span>{formatUsd(previousPrice)}</del>
                  </span>
                )}
                <strong className="text-2xl font-bold">{formatUsd(fromPrice)}</strong>
              </p>
              <p className="text-sm">Por persona en habitación doble</p>
            </>
          )}
        </div>

        <div className={`grid gap-2 ${list ? "sm:flex sm:flex-wrap sm:items-start" : ""}`}>
          {bookingUrl ? (
            <a className={`${homeAction} ${reserveTheme}`} href={bookingUrl} target="_blank" rel="noopener noreferrer">
              Reservar en Meganet<span className="sr-only">. Se abre en una pestaña nueva</span>
            </a>
          ) : (
            <div className="text-center text-sm">
              <button className={`${homeAction} w-full bg-home-bg text-home-muted`} type="button" disabled>Reservar en Meganet</button>
              <p className="mt-1">Reserva no disponible</p>
            </div>
          )}
          <Link className={`${homeAction} text-white ${flash
            ? "bg-home-navy hover:bg-home-navy-hover active:bg-home-navy-dark"
            : "bg-home-blue hover:bg-home-blue-hover active:bg-home-navy"
          }`} href={departuresHref}>Ver salidas</Link>
          {descriptionUrl && (
            <a className={`${homeAction} justify-self-center ${flash
              ? "text-white hover:text-home-ink hover:underline"
              : "text-home-blue hover:text-home-blue-hover active:text-home-navy"
            }`} href={descriptionUrl} target="_blank" rel="noopener noreferrer">
              Ver descriptivo<span className="sr-only">. Se abre en una pestaña nueva</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
