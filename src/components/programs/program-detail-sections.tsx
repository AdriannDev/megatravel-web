import React from "react";
import { visualResource } from "../../lib/content/embed";
import { formatUsd, safeHttpsUrl } from "../../lib/content/format";
import { ProgramCard, type ProgramCardImage } from "./program-card";
import type { ProgramDetailProps } from "./program-detail";
import { VisualResource } from "./visual-resource";

const heading = "text-xl font-semibold";
const block = "min-w-0 space-y-2";
const panel = "rounded-lg border border-web-border p-4";
export const detailLink = "inline-flex min-h-11 min-w-11 items-center font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

export function DetailPhoto({ image, caption, preload, sizes }: {
  image: ProgramCardImage;
  caption?: string;
  preload?: boolean;
  sizes?: string;
}) {
  const url = safeHttpsUrl(image.url);
  if (!url || visualResource(url) || new URL(url).pathname.toLowerCase().endsWith(".webm")) return null;
  const imageSizes = sizes ?? (preload
    ? "(min-width: 1280px) 740px, calc(100vw - 2rem)"
    : "(min-width: 1280px) 144px, (min-width: 768px) 20vw, 33vw");
  return <figure className="hidden min-w-0 space-y-2 has-[img]:block">
    <VisualResource visualImage={image} preload={preload} sizes={imageSizes} />
    {caption?.trim() && <figcaption className="text-sm text-web-muted">{caption}</figcaption>}
  </figure>;
}

function DetailTable({ title, columns, rows }: { title: string; columns: string[]; rows: string[][] }) {
  if (!rows.length) return null;
  return <table role="table" className="block w-full table-fixed text-left md:table print:table">
    <caption className="mb-2 block text-left font-semibold md:table-caption print:table-caption">{title}</caption>
    <thead role="rowgroup" className="sr-only md:not-sr-only md:table-header-group print:not-sr-only print:table-header-group">
      <tr role="row" className="bg-web-brand/5">
        {columns.map((column) => <th key={column} role="columnheader" scope="col" className="p-2">{column}</th>)}
      </tr>
    </thead>
    <tbody role="rowgroup" className="grid gap-2 md:table-row-group print:table-row-group">
      {rows.map((row, index) => <tr key={index} role="row" className="grid break-inside-avoid gap-2 rounded-lg border border-web-border p-2 md:table-row print:table-row">
        {row.map((value, cell) => <td key={columns[cell]} role="cell" className="grid grid-cols-2 gap-2 md:table-cell md:p-2 print:table-cell print:p-2">
          <span aria-hidden="true" className="font-semibold md:hidden print:hidden">{columns[cell]}</span>{value}
        </td>)}
      </tr>)}
    </tbody>
  </table>;
}

type SectionProps = Pick<ProgramDetailProps, "program" | "contact" | "media" | "downloads" | "legalNotice" |
  "passengerPhotos" | "relatedPrograms" | "embedsAllowed"> & { quoteUrl: string | null };

export function DetailSections({ program, media, downloads, legalNotice, embedsAllowed, passengerPhotos, relatedPrograms, contact, quoteUrl }: SectionProps) {
  const listGroups = [
    ["El viaje incluye", program.includes], ["El viaje no incluye", program.excludes], ["Requisitos del viaje", program.requirements],
  ] as const;
  const lists = listGroups.map(([title, items]) => [title, items.filter((text) => text.trim())] as const)
    .filter(([, items]) => items.length > 0);
  const embedUrl = safeHttpsUrl(program.embedUrl);
  const hasResource = (embedUrl && visualResource(embedUrl)) || safeHttpsUrl(media?.visualImage?.url);
  const { hotels, rates, supplements, itinerary, optionalTours, notes } = program;
  const conditions = program.conditions.filter((text) => text.trim());
  const conditionsUrl = safeHttpsUrl(downloads?.conditionsUrl);
  const email = contact?.email?.trim();
  const phone = contact?.phone?.trim();
  const number = phone?.replace(/[\s().-]/g, "");
  const emailUrl = email && /^[^\s@?&#/:\\%]+@[^\s@?&#/:\\%]+$/.test(email) ? `mailto:${encodeURIComponent(email).replace("%40", "@")}` : null;
  const phoneUrl = number && /^\+?\d+$/.test(number) ? `tel:${number}` : null;
  const destinations = [[emailUrl, "Correo", email], [phoneUrl, "Teléfono", phone], [quoteUrl, "WhatsApp", null]] as const;
  const safeDestination = (href: string) => /^\/(?![/\\])[^\s\\]*$/.test(href) || safeHttpsUrl(href);
  const related = relatedPrograms?.filter(({ departuresHref, detailHref }) => safeDestination(departuresHref) && safeDestination(detailHref));

  return <>
    {(hasResource || lists.length > 0) && <div className="hidden items-start gap-4 has-[section,aside_img,aside_a]:grid xl:has-[section]:has-[aside_img,aside_a]:grid-cols-2 print:grid-cols-1 print:not-has-[section]:hidden">
      {lists.length > 0 && <div className="grid gap-4">
        {lists.map(([title, items]) => <section key={title} className={block}>
          <h2 className={heading}>{title}</h2>
          <ul className="list-disc space-y-2 ps-5">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </section>)}
      </div>}
      {hasResource && <aside className="hidden min-w-0 has-[img,a]:block print:hidden">
        <VisualResource embedUrl={embedUrl} visualImage={media?.visualImage} embedsAllowed={embedsAllowed}
          sizes={`(min-width: 1280px) ${lists.length ? 616 : 1248}px, calc(100vw - 2rem)`} />
      </aside>}
    </div>}
    {itinerary.length > 0 && <section className="grid items-start gap-4 xl:has-[img]:grid-cols-[2fr_1fr] print:grid-cols-1">
      <div className="grid gap-4">
        <h2 className={heading}>Día a día del programa</h2>
        <ol className="space-y-2">{[...itinerary].sort((a, b) => a.day - b.day).map(({ day, title, body }) => (
          <li key={day} className={`${panel} break-inside-avoid space-y-2`}>
            <h3 className="font-semibold">Día {day} · {title}</h3><p className="whitespace-pre-line">{body}</p>
          </li>
        ))}</ol>
      </div>
      {media?.itineraryPhotos?.length ? <div className="hidden content-start gap-4 has-[img]:grid">
        {media.itineraryPhotos.map((photo, index) => <DetailPhoto key={index} image={photo} caption={photo.caption}
          sizes="(min-width: 1280px) 411px, calc(100vw - 2rem)" />)}
      </div> : null}
    </section>}
    {(hotels.length > 0 || rates.length > 0 || supplements.length > 0 || notes.keepInMind.trim()) && <section className="grid gap-4">
      <h2 className={heading}>Hoteles previstos y precios por persona</h2>
      <div className="grid items-start gap-4 empty:hidden xl:has-[>table+div]:grid-cols-[3fr_2fr] print:grid-cols-1">
        <DetailTable title="Hoteles" columns={["País", "Ciudad", "Hotel", "Categoría"]}
          rows={hotels.map(({ country, city, hotel, category }) => [country, city, hotel, category])} />
        {(rates.length > 0 || supplements.length > 0) && <div className="grid gap-4">
          <DetailTable title="Tarifas" columns={["Tipo de habitación", "Precio por persona"]} rows={rates.map(({ label, amount }) => [label, formatUsd(amount)])} />
          <DetailTable title="Suplementos" columns={["Concepto", "Importe"]} rows={supplements.map(({ label, amount }) => [label, formatUsd(amount)])} />
        </div>}
      </div>
      {notes.keepInMind.trim() && <div className={`${panel} space-y-2 bg-web-brand/5`}>
        <h3 className="font-semibold">Ten en cuenta</h3><p className="whitespace-pre-line">{notes.keepInMind}</p>
      </div>}
    </section>}
    {optionalTours.length > 0 && <section className={block}>
      <h2 className={heading}>Tours opcionales</h2>
      <ul className="grid gap-2 md:grid-cols-2">{optionalTours.map(({ name, body, amount }, index) => (
        <li key={index} className={`${panel} space-y-2`}>
          <h3 className="font-semibold">{name}</h3><p className="whitespace-pre-line">{body}</p>
          {amount !== null && <p className="font-semibold text-web-brand">{formatUsd(amount)}</p>}
        </li>
      ))}</ul>
    </section>}
    {passengerPhotos?.some(({ url }) => safeHttpsUrl(url)) && <section className="hidden space-y-2 has-[img]:block">
      <h2 className={heading}>Experiencias de pasajeros</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {passengerPhotos.map((photo, index) => <DetailPhoto key={index} image={photo} caption={photo.caption}
          sizes="(min-width: 1280px) 405px, (min-width: 768px) 50vw, calc(100vw - 2rem)" />)}
      </div>
    </section>}
    {related && related.length > 0 && <section className={block}>
      <h2 className={heading}>Programas relacionados</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 print:[&_a.bg-web-reserve]:hidden print:[&_button]:hidden">{related.map((card, index) => <ProgramCard key={index} {...card} />)}</div>
    </section>}
    {(conditions.length > 0 || notes.conditions.trim() || conditionsUrl || legalNotice?.trim()) && <section className={block}>
      <h2 className={heading}>Condiciones del programa</h2>
      {conditions.length > 0 && <ul className="list-disc space-y-2 ps-5">{conditions.map((text, index) => <li key={index}>{text}</li>)}</ul>}
      {notes.conditions.trim() && <p className="whitespace-pre-line">{notes.conditions}</p>}
      {conditionsUrl && <a href={conditionsUrl} className={`${detailLink} text-web-brand`}>Ver términos y condiciones generales</a>}
      {legalNotice?.trim() && <p className="whitespace-pre-line text-web-muted">{legalNotice}</p>}
    </section>}
    {(emailUrl || phoneUrl || quoteUrl) && <section className={block}>
      <h2 className={heading}>Contacto comercial</h2>
      <ul className="flex flex-wrap gap-x-4 gap-y-2">{destinations.map(([href, label, value]) => href && <li key={label}>
        <a href={href} className={`${detailLink} text-web-brand`}>{label}{value && ` · ${value}`}</a>
      </li>)}</ul>
    </section>}
  </>;
}
