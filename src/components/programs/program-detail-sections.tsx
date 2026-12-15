import { Check, ClipboardCheck, Download, ExternalLink, FileText, ImageOff, Info, MapPin, Play, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { type ReactNode } from "react";
import { visualResource } from "../../lib/content/embed";
import type { ProgramJson } from "../../lib/content/export";
import { formatUsd, safeHttpsUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";
import { buttonOutline, container, eyebrow, focusRing, photoTag } from "./detail";
import { Carousel } from "./detail/carousel";
import { ItineraryDialogButton, ItineraryTimeline, RelatedDetailsButton, SupplementsDialogButton } from "./detail/detail-dialogs";
import { Experiences } from "./detail/experiences";
import type { ProgramCardProps } from "./program-card";
import { VisualResource } from "./visual-resource";
import type { DetailTour, PassengerPhoto, ProgramDetailMedia, ProgramDetailProps } from "./program-detail";

type SectionData = {
  program: ProgramJson;
  media?: ProgramDetailMedia;
  tours: DetailTour[];
  passengerPhotos: PassengerPhoto[];
  relatedPrograms: ProgramCardProps[];
  conditions: ReturnType<typeof conditionsOf>;
};

const RELATED_LIMIT = 8;
const nonEmpty = (items: readonly string[]) => items.filter((text) => text.trim());
const relativeOrHttps = (href: string) => /^\/(?![/\\])[^\s\\]*$/.test(href) || safeHttpsUrl(href);
const relatedOf = (programs: ProgramCardProps[]) => programs
  .filter(({ departuresHref, detailHref }) => relativeOrHttps(departuresHref) && relativeOrHttps(detailHref)).slice(0, RELATED_LIMIT);
/** Safe HTTPS URL of a still photo; null for unsafe links, embeds and videos (they never go in a photo slot). */
export function photoUrl(url: string | null | undefined) {
  const safe = safeHttpsUrl(url);
  return safe && !visualResource(safe) && !new URL(safe).pathname.toLowerCase().endsWith(".webm") ? safe : null;
}
const itineraryPhotosOf = (media?: ProgramDetailMedia) => media?.itineraryPhotos?.filter(({ url }) => photoUrl(url)) ?? [];

/** Social posts use the consent facade. Other links keep the external publication fallback. */
function reelOf(program: ProgramJson, media?: ProgramDetailMedia) {
  const link = safeHttpsUrl(program.reel?.url) ?? safeHttpsUrl(program.embedUrl);
  const resource = link ? visualResource(link) : null;
  const poster = [media?.visualImage, media?.gallery?.[0], media?.heroImage].find((image) => photoUrl(image?.url)) ?? null;
  if (!link && !photoUrl(media?.visualImage?.url)) return null;
  return { link, social: resource?.mode === "Red social", video: resource?.mp4 ? resource.preview : null, poster, caption: program.reel?.caption?.trim() || null };
}

/** Sticky-nav anchors of the sections that render, in page order (prototype `getSections`). */
export function conditionsOf({ program, downloads, generalTermsUrl }: Pick<ProgramDetailProps, "program" | "downloads" | "generalTermsUrl">) {
  const items = nonEmpty(program.conditions);
  const notice = program.legalNotice?.trim();
  const terms = safeHttpsUrl(generalTermsUrl);
  const mode = downloads?.conditionsMode;
  const url = downloads?.conditionsUrl;
  const href = mode === "auto"
    ? (url === `/programas/${program.code}/descargables/condiciones` ? url : null)
    : safeHttpsUrl(url);
  return items.length || notice || terms || href ? { items, notice, terms, href, mode } : null;
}

export function detailSectionIds({ program, media, tours, passengerPhotos, relatedPrograms, conditions }: SectionData) {
  const visible: [string, string, unknown][] = [
    ["salidas", "Salidas", true],
    ["incluye", "Incluye", nonEmpty([...program.includes, ...program.excludes, ...program.requirements]).length || reelOf(program, media) || safeHttpsUrl(program.descriptionUrl)],
    ["itinerario", "Itinerario", program.itinerary.length],
    ["tarifas", "Tarifas", program.hotels.length || program.rates.length || program.supplements.length],
    ["opcionales", "Opcionales", tours.length],
    ["experiencias", "Experiencias", passengerPhotos.length],
    ["relacionados", "Programas relacionados", relatedOf(relatedPrograms).length],
    ["condiciones", "Condiciones", conditions],
  ];
  return visible.filter(([, , shown]) => shown).map(([id, label]) => ({ id, label }));
}

function Section({ id, alt, padding = "py-20 max-[760px]:py-10", children }: { id: string; alt?: boolean; padding?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`}
      className={`scroll-mt-[76px] max-[760px]:scroll-mt-4 print:py-6 ${padding} ${alt ? "bg-home-bg" : ""}`}>
      <div className={container}>{children}</div>
    </section>
  );
}

function SectionHeading({ id, kicker, title, description, actions }: { id: string; kicker: string; title: string; description?: string | null; actions?: ReactNode }) {
  const heading = (
    <div className="min-w-0">
      <p className={`${eyebrow} flex items-center gap-2.5 before:h-0.5 before:w-[18px] before:flex-none before:bg-home-accent`}>{kicker}</p>
      <h2 id={`${id}-titulo`} className="mt-[9px] text-balance text-[clamp(28px,2.5vw,36px)] font-normal leading-[1.15] tracking-[-1.1px] text-home-ink-body max-[760px]:text-[28px] max-[760px]:tracking-[-.85px] max-[370px]:text-[25px]">{title}</h2>
      {description && <p className="mt-[11px] max-w-[65ch] text-[15px] leading-[1.45] text-home-catalog-muted max-[760px]:mt-2 max-[760px]:text-sm">{description}</p>}
    </div>
  );
  if (actions === undefined) return heading;
  return <header className="mb-8 flex items-end justify-between gap-4 max-[760px]:mb-6 max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-[13px]">{heading}{actions}</header>;
}

function Notes({ items }: { items: readonly string[] }) {
  const notes = nonEmpty(items);
  if (!notes.length) return null;
  return (
    <div className="mt-[15px] text-xs leading-[1.55] text-home-catalog-muted">
      <strong className="mb-1 block text-mt-secondary">Ten en cuenta:</strong>
      <ul className="list-disc ps-[18px]">{notes.map((note, index) => <li key={index}>{note}</li>)}</ul>
    </div>
  );
}

const th = "h-[39px] bg-home-bg px-4 text-[11px] font-bold uppercase leading-[1.3] tracking-[1px] text-home-muted max-[760px]:px-3 max-[760px]:text-[10px] max-[760px]:tracking-[.6px]";
const td = "h-12 border-t border-home-border px-4 py-[9px] leading-[1.45] max-[760px]:px-3";
const tableFrame = "overflow-clip rounded-home-lg border border-home-border";
const subheading = "mb-[13px] text-lg font-bold leading-tight tracking-[-.3px] text-home-ink max-[760px]:mb-3";

/** Label + USD price table; rows from `visible` on are shown only without JavaScript and in print (their dialog has them). */
function PriceTable({ rows, columns, visible = rows.length, roomRates = false }: {
  rows: readonly { label: string; amount: number }[]; columns: [string, string]; visible?: number; roomRates?: boolean;
}) {
  return (
    <div className={tableFrame}>
      <table className="w-full border-collapse text-left text-sm">
        <thead><tr><th scope="col" className={th}>{columns[0]}</th><th scope="col" className={`${th} text-right`}>{columns[1]}</th></tr></thead>
        <tbody>
          {rows.map(({ label, amount }, index) => (
            <tr key={index} className={index < visible ? undefined : "hidden noscript:table-row print:table-row"}>
              <td className={td}>{label}{roomRates && label === "Niño" && <small className="text-xs text-home-catalog-muted"> (2 a 11 años)</small>}</td>
              <td className={`${td} whitespace-nowrap text-right text-base font-bold tracking-[-.2px] text-home-ink tabular-nums max-[760px]:text-sm`}>{formatUsd(amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type SectionsProps = SectionData & { whatsapp?: string | null };

/** Sections under Salidas (spec 017 §3.8–14), each hidden without data; wrapped in `#descriptivo` (target of the card link). */
export function DetailSections({ program, media, tours, passengerPhotos, relatedPrograms, conditions, whatsapp }: SectionsProps) {
  return (
    <div id="descriptivo" className="scroll-mt-[76px] max-[760px]:scroll-mt-4">
      <Inclusions program={program} media={media} />
      <Itinerary program={program} photos={itineraryPhotosOf(media)} whatsapp={whatsapp} />
      <HotelsAndRates program={program} />
      <OptionalTours tours={tours} />
      <Experiences title={program.title} photos={passengerPhotos.map(({ url, alt, width, height, caption }) => ({ url, alt, width, height, caption }))} />
      <RelatedPrograms programs={relatedOf(relatedPrograms)} subtitle={program.relatedSubtitle} whatsapp={whatsapp} />
      {conditions && <Conditions {...conditions} />}
    </div>
  );
}

const serviceIcon = "grid size-[22px] flex-none place-items-center rounded-full";

function ServiceList({ title, items, icon, tone, divided }: { title: string; items: string[]; icon: ReactNode; tone: string; divided?: boolean }) {
  if (!items.length) return null;
  return (
    <div className={divided ? "mt-8 border-t border-home-border pt-[29px] first:mt-0 first:border-0 first:pt-0 max-[760px]:mt-[23px] max-[760px]:pt-[22px]" : undefined}>
      <h3 className={subheading}>{title}</h3>
      <ul className={`grid gap-2.5 text-[15px] leading-[23px] max-[760px]:text-sm max-[760px]:leading-[1.55] ${tone}`}>
        {items.map((item, index) => <li key={index} className="flex items-start gap-3 max-[760px]:gap-2">{icon}{item}</li>)}
      </ul>
    </div>
  );
}

function Inclusions({ program, media }: { program: ProgramJson; media?: ProgramDetailMedia }) {
  const [includes, excludes, requirements] = [program.includes, program.excludes, program.requirements].map(nonEmpty);
  const reel = reelOf(program, media);
  const descriptionUrl = safeHttpsUrl(program.descriptionUrl);
  const hasLists = includes.length + excludes.length + requirements.length > 0;
  if (!hasLists && !reel && !descriptionUrl) return null;
  return (
    <Section id="incluye">
      <div className={`grid items-start gap-8 max-[760px]:gap-6 print:block ${reel ? "grid-cols-[minmax(0,735fr)_minmax(0,553fr)] max-[760px]:grid-cols-1" : ""}`}>
        <div className="min-w-0">
          <div className="mb-8 max-[760px]:mb-6">
            <SectionHeading id="incluye" kicker={hasLists ? "Qué incluye" : "Información del programa"} title={hasLists ? "Todo lo que va en el programa" : "Descriptivo del programa"} />
          </div>
          <ServiceList title="El viaje incluye" items={includes} tone="text-home-ink-body" divided
            icon={<span className={`${serviceIcon} bg-detail-available-bg text-detail-available-ink`}><Check aria-hidden="true" size={14} strokeWidth={2.5} /></span>} />
          <ServiceList title="El viaje no incluye" items={excludes} tone="text-mt-secondary" divided
            icon={<span className={`${serviceIcon} bg-home-border-subtle text-home-muted`}><X aria-hidden="true" size={14} strokeWidth={2.5} /></span>} />
          <ServiceList title="Requisitos del viaje" items={requirements} tone="text-mt-secondary" divided
            icon={<span className={`${serviceIcon} bg-home-outline-hover text-home-navy`}><ClipboardCheck aria-hidden="true" size={13} strokeWidth={2.25} /></span>} />
          {descriptionUrl && (
            <a href={descriptionUrl} target="_blank" rel="noopener noreferrer"
              className={`mt-6 inline-flex min-h-11 items-center gap-2 rounded-home-sm text-sm font-semibold text-home-blue hover:underline hover:underline-offset-3 print:hidden ${focusRing}`}>
              Ver descriptivo original<ExternalLink aria-hidden="true" size={15} /><span className="sr-only"> (se abre en una pestaña nueva)</span>
            </a>
          )}
        </div>
        {reel && <ReelCard title={program.title} {...reel} />}
      </div>
    </Section>
  );
}

function ReelCard({ title, link, video, social, poster, caption }: NonNullable<ReturnType<typeof reelOf>> & { title: string }) {
  if (social) return (
    <article aria-label={`Recurso del programa ${title}`} className="w-[min(100%,422px)] justify-self-center print:hidden">
      <VisualResource embedUrl={link} visualImage={poster} sizes="(max-width: 760px) 100vw, 422px" />
      {caption && <p className="mt-3 text-sm text-home-ink-body">{caption}</p>}
    </article>
  );
  const posterUrl = photoUrl(poster?.url);
  const cover = posterUrl && poster && (
    <Image src={posterUrl} alt={link ? "" : poster.alt} fill sizes="(max-width: 760px) 100vw, 422px" className="object-cover" />
  );
  return (
    <article aria-label={`Recurso del programa ${title}`}
      className="w-[min(100%,422px)] justify-self-center overflow-clip rounded-home-xl border border-home-border bg-home-surface shadow-detail-card max-[760px]:w-full print:hidden">
      <header className="flex min-h-[59px] items-center gap-2.5 px-3.5 py-2.5">
        <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-home-navy text-xs font-bold text-white">MT</span>
        <div className="min-w-0">
          <strong className="block text-sm text-home-ink">Mega Travel</strong>
          <span className="block truncate text-xs leading-[15px] text-home-catalog-muted">{title}</span>
        </div>
        {link && !video && (
          <a href={link} target="_blank" rel="noopener noreferrer"
            className={`ms-auto inline-flex min-h-11 items-center whitespace-nowrap rounded-home-sm text-[13px] font-semibold text-home-blue hover:underline ${focusRing}`}>
            Ver publicación<span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        )}
      </header>
      <div className="relative aspect-[4/5] w-full bg-home-ink-body max-[760px]:aspect-square">
        {video ? <video src={video} poster={posterUrl ?? undefined} controls playsInline preload="metadata" aria-label={caption ?? title} className="size-full object-cover" />
          : link ? (
            <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Ver la publicación de ${title} (se abre en una pestaña nueva)`}
              className={`group grid size-full place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white`}>
              {cover}
              <span className="relative grid size-14 place-items-center rounded-full bg-home-ink/70 text-white transition-transform group-hover:scale-105 motion-reduce:transition-none">
                <Play aria-hidden="true" size={22} fill="currentColor" className="translate-x-0.5" />
              </span>
            </a>
          ) : cover}
      </div>
      {caption && <p className="px-3.5 pb-3.5 pt-2.5 text-[13px] leading-[1.6]">{caption}</p>}
    </article>
  );
}

function Itinerary({ program, photos, whatsapp }: { program: ProgramJson; photos: PassengerPhoto[]; whatsapp?: string | null }) {
  const { itinerary, title, code, days, nights } = program;
  if (!itinerary.length) return null;
  const sorted = [...itinerary].sort((a, b) => a.day - b.day);
  const more = sorted.length - 3;
  return (
    <Section id="itinerario" alt>
      <div className="mb-8 max-[760px]:mb-6">
        <SectionHeading id="itinerario" kicker={`Itinerario · ${days} días / ${nights} noches`} title="Día a día del programa" />
      </div>
      <div className={`grid items-start gap-[72px] max-[1180px]:gap-[38px] max-[760px]:gap-6 print:block ${photos.length ? "grid-cols-2 max-[760px]:grid-cols-1" : ""}`}>
        <div className="min-w-0">
          <div className="noscript:hidden print:hidden">
            <ItineraryTimeline days={sorted} limit={3} />
            {more > 0 && <p className="mb-[30px] ms-[58px] mt-1 text-[13px] text-mt-secondary max-[760px]:mb-[18px] max-[760px]:ms-12">{more} {more === 1 ? "día más" : "días más"}</p>}
            <ItineraryDialogButton title={title} code={code} days={days} nights={nights} itinerary={sorted} whatsapp={whatsapp}
              className={`${buttonOutline} min-h-12 max-[760px]:w-full`} />
          </div>
          <div className="hidden noscript:block print:block"><ItineraryTimeline days={sorted} /></div>
        </div>
        {photos.length > 0 && (
          <div className="min-w-0 max-[760px]:-order-1 print:hidden">
            <Carousel variant="single" label="Fotos del itinerario" arrowsLabel="Fotos" dotsLabel="Foto del itinerario">
              {photos.map((photo, index) => (
                <figure key={index}>
                  <div className="relative aspect-[4/3] overflow-clip rounded-home-xl bg-home-outline-hover max-[760px]:aspect-[1.49]">
                    <Image src={photoUrl(photo.url) ?? ""} alt={photo.alt} fill sizes="(max-width: 760px) 100vw, 50vw" className="object-cover" />
                    <span className={`${photoTag} absolute left-3 top-3`}><MapPin aria-hidden="true" size={11} />Foto: {photo.alt}</span>
                  </div>
                  {photo.caption.trim() && <figcaption className="mt-[13px] text-sm max-[760px]:mt-2 max-[760px]:text-xs">{photo.caption}</figcaption>}
                </figure>
              ))}
            </Carousel>
          </div>
        )}
      </div>
    </Section>
  );
}

function HotelsAndRates({ program }: { program: ProgramJson }) {
  const { hotels, rates, supplements, title, code } = program;
  if (!hotels.length && !rates.length && !supplements.length) return null;
  const stars = "inline-block whitespace-nowrap rounded-home-sm bg-home-outline-hover px-2 text-[13px] leading-6 text-home-navy";
  const both = hotels.length > 0 && (rates.length > 0 || supplements.length > 0);
  return (
    <Section id="tarifas">
      <div className="mb-8 max-[760px]:mb-6">
        <SectionHeading id="tarifas" kicker="Hoteles, tarifas y suplementos" title="Hoteles previstos y precios por persona" />
      </div>
      <div className={`grid items-start gap-8 max-[760px]:gap-6 print:block print:space-y-6 ${both ? "grid-cols-[minmax(0,763fr)_minmax(0,525fr)] max-[760px]:grid-cols-1" : ""}`}>
        {hotels.length > 0 && (
          <div className="min-w-0 print:break-inside-avoid">
            <h3 className={subheading}>Hoteles</h3>
            <div className={`${tableFrame} max-[760px]:hidden print:block`}>
              <table className="w-full border-collapse text-left text-sm">
                <thead><tr>{["País", "Ciudad", "Hotel", "Categoría"].map((column, index) => (
                  <th key={column} scope="col" className={`${th} ${["w-[30%]", "w-[17%]", "w-[37%]", ""][index]}`}>{column}</th>
                ))}</tr></thead>
                <tbody>{hotels.map(({ country, city, hotel, category }, index) => (
                  <tr key={index}>
                    <td className={`${td} h-[53px] text-mt-secondary`}>{country}</td><td className={`${td} font-semibold`}>{city}</td>
                    <td className={td}>{hotel}</td><td className={td}><b className={`${stars} font-normal`}>{category}</b></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <ul className="hidden rounded-home-lg border border-home-border max-[760px]:grid print:hidden">
              {hotels.map(({ country, city, hotel, category }, index) => (
                <li key={index} className="flex min-h-[61px] items-center justify-between gap-3 border-home-border px-3 py-[9px] text-sm [&+li]:border-t">
                  <div className="min-w-0"><strong className="font-semibold">{city}</strong> <span className="text-xs text-home-catalog-muted">· {country}</span>
                    <p className="mt-0.5 text-xs leading-[1.4] text-home-catalog-muted">{hotel}</p></div>
                  <b className={`${stars} font-normal`}>{category}</b>
                </li>
              ))}
            </ul>
            <Notes items={program.hotelNotes} />
          </div>
        )}
        {(rates.length > 0 || supplements.length > 0) && (
          <div className="min-w-0 print:break-inside-avoid">
            {rates.length > 0 && <>
              <h3 className={subheading}>Tarifas</h3>
              <PriceTable rows={rates} columns={["Tipo de habitación", "Precio por persona"]} roomRates />
              <Notes items={program.rateNotes} />
            </>}
            {supplements.length > 0 && (
              <div className={rates.length ? "mt-8 max-[760px]:mt-6" : undefined}>
                <h3 className={subheading}>Suplementos</h3>
                <PriceTable rows={supplements} columns={["Detalle", "Precio"]} visible={2} />
                {supplements.length > 2 && <SupplementsDialogButton title={title} code={code} supplements={supplements} notes={program.supplementNotes}
                  className={`${buttonOutline} mt-4 w-full noscript:hidden print:hidden`} />}
                <Notes items={program.supplementNotes} />
              </div>
            )}
          </div>
        )}
      </div>
    </Section>
  );
}

const card = "flex h-full flex-col overflow-clip rounded-home-card border border-home-border bg-home-surface";
const clamp2 = "line-clamp-2 [overflow-wrap:anywhere]";

function OptionalTours({ tours }: { tours: DetailTour[] }) {
  if (!tours.length) return null;
  return (
    <Section id="opcionales" alt>
      <Carousel label="Tours opcionales" arrowsLabel="Opcionales" dotsLabel="Página de opcionales"
        heading={<SectionHeading id="opcionales" kicker="Tours opcionales" title="Experiencias para sumar al viaje" />}>
        {tours.map(({ name, body, amount, city, imageUrl }, index) => {
          const image = photoUrl(imageUrl);
          return (
            <article key={index} className={card}>
              <div className="relative aspect-video w-full flex-none bg-home-outline-hover">
                {image ? <Image src={image} alt="" fill sizes="(max-width: 760px) 76vw, (max-width: 960px) 33vw, 25vw" className="object-cover" />
                  : <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs font-semibold text-home-navy">
                    <ImageOff aria-hidden="true" size={26} strokeWidth={1.5} />Imagen no disponible
                  </span>}
                {image && city && <span className={`${photoTag} absolute left-3 top-3`}><MapPin aria-hidden="true" size={11} />{city}</span>}
              </div>
              <div className="flex flex-1 flex-col p-[18px] max-[760px]:px-[15px] max-[760px]:py-3.5">
                {city && <p className={`${eyebrow} truncate tracking-[1.1px]`}>{city}</p>}
                <h3 title={name} className={`${clamp2} mt-2 min-h-[2lh] text-[17px] font-bold leading-tight text-home-ink`}>{name}</h3>
                <p title={body} className={`${clamp2} mb-3 mt-1.5 min-h-[2lh] whitespace-pre-line text-[13px] leading-[1.45] text-home-catalog-muted`}>{body}</p>
                <p className="mt-auto border-t border-home-border pt-2.5">
                  {amount === null ? <strong className="text-base text-home-ink">Precio a consultar</strong>
                    : <><strong className="text-xl tracking-[-.6px] text-home-ink tabular-nums">{formatUsd(amount)}</strong> <small className="text-xs text-home-catalog-muted">por persona</small></>}
                </p>
              </div>
            </article>
          );
        })}
      </Carousel>
    </Section>
  );
}

function RelatedPrograms({ programs, subtitle, whatsapp }: { programs: ProgramCardProps[]; subtitle: string | null; whatsapp?: string | null }) {
  if (!programs.length) return null;
  return (
    <Section id="relacionados">
      <Carousel label="Lista de programas relacionados" arrowsLabel="Programas" dotsLabel="Página de programas" hint="Desliza para descubrir más programas"
        heading={<SectionHeading id="relacionados" kicker="Sigue explorando" title="Programas relacionados" description={subtitle?.trim()} />}>
        {programs.map(({ program, image, detailHref, departuresHref }) => {
          const photo = photoUrl(image?.url);
          const country = program.destination || program.zones.join(" · ") || null;
          const route = program.cities.join(" · ") || null;
          const duration = `${program.days} días / ${program.nights} noches`;
          return (
            <article key={program.code} className={card}>
              <div className="relative aspect-[312/226] w-full flex-none bg-home-outline-hover">
                {photo ? <Image src={photo} alt="" fill sizes="(max-width: 760px) 76vw, (max-width: 960px) 33vw, 25vw" className="object-cover" />
                  : <ImageOff aria-hidden="true" size={26} strokeWidth={1.5} className="absolute inset-0 m-auto text-home-navy" />}
                <span className="absolute -bottom-5 right-3 inline-flex min-h-[27px] items-center rounded-home-sm bg-home-blue px-[11px] text-[11px] font-extrabold uppercase leading-tight text-white shadow-[0_4px_8px_rgba(21,45,73,.14)]">{duration}</span>
              </div>
              <div className="flex flex-1 flex-col px-[18px] pb-[18px] pt-7 max-[760px]:px-[15px]">
                <p className="grid grid-cols-[minmax(0,1fr)_auto] gap-2.5 text-[11px] font-semibold leading-[1.23] text-home-catalog-muted">
                  <span title={country ?? undefined} className={`${eyebrow} truncate tracking-[1.1px]`}>{country}</span><span>{formatMtpe(program.code)}</span>
                </p>
                <h3 title={program.title} className={`${clamp2} mt-2.5 min-h-[2lh] text-[19px] font-bold leading-[1.28] tracking-[-.45px] text-home-ink`}>
                  <Link href={detailHref} className={`rounded-home-sm hover:text-home-blue ${focusRing}`}>{program.title}</Link>
                </h3>
                <p title={route ?? undefined} className={`${clamp2} mb-3.5 mt-1.5 min-h-[2lh] text-[11px] leading-normal text-home-catalog-muted`}>{route}</p>
                <p className="mt-auto grid border-t border-home-border pt-3.5 text-xs leading-[1.45] text-home-catalog-muted">
                  <span>{program.fromPrice === null ? "Tarifa" : "Desde"}</span>
                  <strong className="text-[28px] leading-[1.1] tracking-[-.8px] text-home-ink tabular-nums">{program.fromPrice === null ? "Consultar" : formatUsd(program.fromPrice)}</strong>
                  <span>{program.fromPrice === null ? " " : "Por persona en habitación doble"}</span>
                </p>
                <div className="mt-3.5 print:hidden">
                  <RelatedDetailsButton whatsapp={whatsapp} item={{ code: program.code, title: program.title, country, duration, route,
                    fromPrice: program.fromPrice, image: photo && image ? { ...image, url: photo } : null, href: departuresHref }} />
                </div>
              </div>
            </article>
          );
        })}
      </Carousel>
    </Section>
  );
}

function Conditions({ items, notice, terms, href, mode }: NonNullable<SectionData["conditions"]>) {
  return (
    <Section id="condiciones" alt padding="pb-20 pt-[72px] max-[760px]:py-10">
      <header className="flex items-center justify-between gap-4 max-[760px]:flex-col max-[760px]:items-start">
        <h2 id="condiciones-titulo" className="text-[28px] font-bold leading-[1.2] tracking-[-.6px] text-home-ink-body max-[760px]:text-[25px]">Condiciones del programa</h2>
        {terms && (
          <a href={terms} target="_blank" rel="noopener noreferrer" className={`${buttonOutline} min-h-[46px] max-[760px]:w-full print:hidden`}>
            <FileText aria-hidden="true" size={17} />Ver términos y condiciones generales<span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        )}
      </header>
      {items.length > 0 && (
        <ul className="mt-6 list-disc columns-2 gap-x-[68px] ps-[18px] text-[13px] leading-[1.65] text-mt-secondary max-[760px]:mt-[18px] max-[760px]:columns-1 max-[760px]:space-y-1.5 max-[760px]:leading-[1.6]">
          {items.map((text, index) => (
            <li key={index} className={href && index >= 3 ? "break-inside-avoid hidden print:list-item" : "break-inside-avoid"}>{text}</li>
          ))}
        </ul>
      )}
      {notice && (
        <p className="mt-6 flex min-h-[65px] items-center gap-[15px] whitespace-pre-line rounded-home-lg border border-home-promo-border bg-home-promo-bg px-[23px] py-4 text-[13px] font-bold uppercase leading-[1.55] text-home-promo-ink
          max-[760px]:items-start max-[760px]:gap-[9px] max-[760px]:px-3.5 max-[760px]:py-3 max-[760px]:text-[11px]">
          <Info aria-hidden="true" size={20} className="flex-none max-[760px]:mt-0.5" />{notice}
        </p>
      )}
      {href && (
        <a data-download={mode === "link" ? undefined : "pdf"} href={href} target={mode === "auto" ? undefined : "_blank"} rel={mode === "auto" ? undefined : "noopener noreferrer"}
          className={`${buttonOutline} mt-6 min-h-[46px] max-[760px]:w-full print:hidden`}>
          {mode === "auto" ? <Download aria-hidden="true" size={17} className="shrink-0" /> : <ExternalLink aria-hidden="true" size={17} className="shrink-0" />}
          {mode === "link" ? "Ver documento completo de condiciones" : "Ver documento completo de condiciones (PDF)"}
          <span className="sr-only">{mode === "auto" ? " (se descarga)" : " (se abre en una pestaña nueva)"}</span>
        </a>
      )}
    </Section>
  );
}
