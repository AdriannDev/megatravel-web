import Link from "next/link";
import React from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatShortDate, formatUsd, safeHttpsUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";

export type ProgramCardImage = {
  url: string;
  alt: string;
};

export type ProgramCardProps = {
  program: ProgramJson;
  departuresHref: string;
  detailHref: string;
  image?: ProgramCardImage | null;
};

const action = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 py-2 text-center font-semibold";
const link = `${action} hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus`;
const badge = "max-w-full rounded-lg border border-web-border bg-web-surface px-2 py-1 font-semibold";

export function ProgramCard({ program, departuresHref, detailHref, image }: ProgramCardProps) {
  const { departures, fromPrice } = program;
  const nextDate = fromPrice === null ? undefined : departures[0]?.date;
  const lowestDeparture = departures.find(({ priceDouble }) => priceDouble === fromPrice);
  const previousPrice = lowestDeparture?.pricePrevious ?? null;
  const promotion = lowestDeparture?.promotion ?? departures.find(({ promotion }) => promotion)?.promotion;
  const lastSeats = departures.some(({ lastSeats }) => lastSeats);
  const bookingUrl = safeHttpsUrl(program.meganetUrl);
  const imageUrl = image && (/^\/(?![/\\])\S*$/.test(image.url) ? image.url : safeHttpsUrl(image.url));

  return (
    <article className="min-w-0 rounded-lg border border-web-border bg-web-surface font-sans text-base text-web-ink wrap-anywhere">
      <div className="relative aspect-square">
        <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-t-lg bg-web-brand text-web-on-brand">
          {/* The image layer leaves the branded fallback visible if the asset fails to load. */}
          <span aria-hidden={imageUrl && image?.alt ? true : undefined}>Sin imagen</span>
          {image && imageUrl && (
            <div
              role={image.alt ? "img" : undefined}
              aria-label={image.alt || undefined}
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: "url(" + JSON.stringify(imageUrl) + ")" }}
            />
          )}
        </div>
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
