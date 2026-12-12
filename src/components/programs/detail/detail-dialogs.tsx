"use client";

/**
 * Trigger buttons and dialogs of the program page (R5, brechas D2, D13, D16, D19, D21; prototype `ProgramDialogs.tsx`).
 * Each `…Button` is a small island: its button plus its DetailDialog. `className?` replaces the default button style.
 *
 * - `ItineraryTimeline` { days: ProgramJson["itinerary"]; limit? }: numbered timeline. Task 3 renders the 3-day
 *   preview of the Itinerario section with `limit={3}`, followed by «N días más» and `ItineraryDialogButton`.
 * - `ItineraryDialogButton` { title; code; days; nights; itinerary; whatsapp?; className? }: «Ver itinerario completo».
 * - `SupplementsDialogButton` { title; code; supplements; notes; className? }: «Ver suplementos completos», placed under
 *   the 2-row supplements table of the Tarifas section (`program.supplements.slice(0, 2)`) when there are more than 2.
 * - `RelatedDetailsButton` { item: RelatedSummary; whatsapp?; className? }: «Ver detalles» of each related card.
 *   RelatedSummary = { code; title; country (string | null); duration («10 días»); route (string | null);
 *   fromPrice (number | null); image (ProgramCardImage | null); href (`/programas/{code}#salidas`) }.
 * - `ContactDialogButton` { title; code; contact: AgencyContact; className? }: «Contactar asesor» in the header;
 *   renders nothing when the agency has no WhatsApp, phone or email.
 */
import { ArrowRight, BedDouble, ListOrdered, Mail, MessageCircle, Phone } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { ProgramJson } from "../../../lib/content/export";
import { formatUsd } from "../../../lib/content/format";
import { formatMtpe } from "../../../lib/content/mtpe";
import type { ProgramCardImage } from "../program-card";
import { buttonBlue, buttonOrange, buttonOutline, focusRing, programQuoteUrl } from ".";
import { DetailDialog } from "./dialog";

type Program = { title: string; code: number };
type Contact = { whatsapp?: string | null; email?: string | null; phone?: string | null };

export type RelatedSummary = {
  code: number;
  title: string;
  country: string | null;
  duration: string;
  route: string | null;
  fromPrice: number | null;
  image: ProgramCardImage | null;
  href: string;
};

function useDialog() {
  const [open, setOpen] = useState(false);
  return { open, show: () => setOpen(true), close: () => setOpen(false) };
}

function QuoteLink({ href, label, className = buttonOrange }: { href: string | null; label: string; className?: string }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {label}<span className="sr-only"> por WhatsApp (se abre en una pestaña nueva)</span>
    </a>
  );
}

export function ItineraryTimeline({ days, limit }: { days: ProgramJson["itinerary"]; limit?: number }) {
  return (
    <ol className="list-none p-0">
      {days.slice(0, limit).map(({ day, title, body }, index) => (
        <li key={`${day}-${index}`} className="relative grid min-h-[113px] grid-cols-[40px_minmax(0,1fr)] gap-x-[18px] pb-[17px]
          before:absolute before:bottom-0 before:left-[19px] before:top-[30px] before:w-0.5 before:bg-home-outline-border last:before:hidden">
          <span aria-hidden="true" className="relative grid size-10 place-items-center rounded-full bg-home-navy text-[13px] font-bold tabular-nums text-white">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="pt-2">
            <h3 className="mb-1.5 font-bold text-home-ink">{title}</h3>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-mt-secondary">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ItineraryDialogButton({ title, code, days, nights, itinerary, whatsapp, className = buttonOutline }: Program & {
  days: number;
  nights: number;
  itinerary: ProgramJson["itinerary"];
  whatsapp?: string | null;
  className?: string;
}) {
  const dialog = useDialog();
  return (
    <>
      <button type="button" className={className} onClick={dialog.show}>
        <ListOrdered aria-hidden="true" size={18} />Ver itinerario completo
      </button>
      {dialog.open && (
        <DetailDialog size="reference" title={title} eyebrow={`Itinerario completo · ${days} días / ${nights} noches`} subtitle={formatMtpe(code)}
          onClose={dialog.close}
          footer={<>
            <p>El orden de las visitas puede variar sin alterar los servicios.</p>
            <QuoteLink href={programQuoteUrl(whatsapp, title, code)} label="Cotizar ahora" className={`${buttonOrange} min-w-[133px]`} />
          </>}>
          <ItineraryTimeline days={itinerary} />
        </DetailDialog>
      )}
    </>
  );
}

export function SupplementsDialogButton({ title, code, supplements, notes, className = `${buttonOutline} w-full` }: Program & {
  supplements: ProgramJson["supplements"];
  notes: string[];
  className?: string;
}) {
  const dialog = useDialog();
  return (
    <>
      <button type="button" className={className} onClick={dialog.show}>
        <BedDouble aria-hidden="true" size={18} />Ver suplementos completos
      </button>
      {dialog.open && (
        <DetailDialog size="reference" title={title} eyebrow="Suplementos completos" subtitle={`${formatMtpe(code)} · Importes adicionales en USD`}
          onClose={dialog.close}
          footer={<>
            <p>Importes en USD · Sujetos a disponibilidad.</p>
            <button type="button" className={`${buttonOrange} min-w-[133px]`} onClick={dialog.close}>Entendido</button>
          </>}>
          <p className="text-sm leading-relaxed text-mt-secondary">Consulta los cargos adicionales por temporada, fechas especiales y noches adicionales.</p>
          <div className="mt-8 overflow-x-auto rounded-home-card border border-home-border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-home-bg text-left text-[11px] uppercase tracking-[1px] text-home-catalog-muted">
                <tr><th scope="col" className="px-5 py-3 font-bold">Detalle</th><th scope="col" className="px-5 py-3 text-right font-bold">Precio</th></tr>
              </thead>
              <tbody>
                {supplements.map(({ label, amount }, index) => (
                  <tr key={`${label}-${index}`} className="border-t border-home-border">
                    <td className="px-5 py-3 text-home-ink-body">{label}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-base font-bold tabular-nums tracking-[-.2px] text-home-ink">{formatUsd(amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {notes.length > 0 && (
            <div className="mt-7 rounded-home-md bg-home-bg p-5">
              <h3 className="font-bold text-home-ink">Ten en cuenta</h3>
              <ul className="mt-3 grid list-disc gap-3 pl-3.5 text-xs text-home-catalog-muted">{notes.map((note, index) => <li key={index}>{note}</li>)}</ul>
            </div>
          )}
          <p className="mt-6 text-xs text-home-catalog-muted">Los importes se reconfirman al momento de reservar.</p>
        </DetailDialog>
      )}
    </>
  );
}

export function RelatedDetailsButton({ item, whatsapp, className = `${buttonOrange} w-full` }: { item: RelatedSummary; whatsapp?: string | null; className?: string }) {
  const dialog = useDialog();
  return (
    <>
      <button type="button" className={className} aria-label={`Ver detalles de ${item.title}`} onClick={dialog.show}>
        Ver detalles<ArrowRight aria-hidden="true" size={16} />
      </button>
      {dialog.open && (
        <DetailDialog size="compact" title={item.title} eyebrow={formatMtpe(item.code)} subtitle={[item.country, item.duration].filter(Boolean).join(" · ")}
          onClose={dialog.close}>
          <div className="grid gap-4 text-sm leading-relaxed text-mt-secondary">
            {item.image && (
              <div className="relative aspect-video overflow-hidden rounded-home-card bg-home-outline-hover">
                <Image src={item.image.url} alt="" fill sizes="(max-width: 583px) 100vw, 480px" className="object-cover" />
              </div>
            )}
            {item.route && <p>{item.route}</p>}
            {item.fromPrice !== null && <p>Desde <strong className="text-home-ink tabular-nums">{formatUsd(item.fromPrice)}</strong> por persona en habitación doble.</p>}
            <a href={item.href} className={buttonOutline}>Ver programa y salidas</a>
            <QuoteLink href={programQuoteUrl(whatsapp, item.title, item.code)} label="Cotizar programa" />
          </div>
        </DetailDialog>
      )}
    </>
  );
}

export function ContactDialogButton({ title, code, contact, className = buttonBlue }: Program & { contact: Contact; className?: string }) {
  const dialog = useDialog();
  const quoteUrl = programQuoteUrl(contact.whatsapp, title, code);
  const phone = contact.phone?.trim() || null;
  const tel = phone?.replace(/[^\d+]/g, "") || null;
  const email = contact.email?.trim() || null;
  if (!quoteUrl && !tel && !email) return null;
  return (
    <>
      <button type="button" className={className} onClick={dialog.show}>Contactar asesor</button>
      {dialog.open && (
        <DetailDialog size="compact" title="Contactar a un asesor" eyebrow={formatMtpe(code)} subtitle={title} onClose={dialog.close}>
          <div className="grid gap-4">
            {quoteUrl && (
              <a href={quoteUrl} target="_blank" rel="noopener noreferrer" className={buttonOrange}>
                <MessageCircle aria-hidden="true" size={18} />Cotizar por WhatsApp<span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>
            )}
            {tel && <a href={`tel:${tel}`} className={buttonOutline}><Phone aria-hidden="true" size={16} />Llamar al {phone}</a>}
            {email && (
              <a href={`mailto:${email}?subject=${encodeURIComponent(`${formatMtpe(code)} · ${title}`)}`}
                className={`inline-flex min-h-11 items-center justify-center gap-2 justify-self-center text-sm font-semibold text-home-blue underline-offset-4 hover:underline ${focusRing}`}>
                <Mail aria-hidden="true" size={16} />{email}
              </a>
            )}
          </div>
        </DetailDialog>
      )}
    </>
  );
}
