"use client";

import { CirclePlus, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { todayIn } from "../../../../../../../lib/content/time";
import type { DepartureDetail } from "../../../../../../../lib/operations/detail";
import { SafeImage } from "../../../../../_ui/safe-image";
import { buttonPrimary, buttonSecondary } from "../../../../../_ui/styles";
import { Panel } from "../../../../_ui/panel";
import { ageOn, ASSIST_CARD_LABELS, BookingEditor, DOCUMENT_LABELS, DOCUMENT_STATUS, type BookingView } from "../../../../_editors/booking-editor";
import { CancelDialog } from "../../../../_editors/cancel-dialog";
import { formatDate } from "../../../../consolidado/_consolidado/model";
import { cell, Empty, Sheet } from "../../../../programas/_programas/sheet";
import { renderAttachmentDialog } from "./attachment-dialog";
import { detailPath } from "./paths";

// Spec 019 §2 «Pasajeros» (operaciones-next/components/departure-detail.tsx `Passengers`): passenger register and side column.

type Attachment = DepartureDetail["attachments"][number];

const HEADERS = [
  "N.º", "Asesor", "N.º ID", "Pasajero", "Título", "Fecha de nacimiento", "Edad", "Documentos",
  "Acomodación", "Agencia", "Ciudad de la agencia", "Estado de reserva", "AssistCard",
] as const;
const badge = "inline-flex min-h-[21px] items-center rounded-[5px] px-1.5 py-0.5 text-xs/tight font-bold";
const TONES = { ok: "bg-[#e5f7ed] text-[#14623d]", warn: "bg-[#fff0d4] text-[#754b08]", bad: "bg-[#fde9ed] text-[#9d273c]" } as const;
const DOCUMENT_TONES = { ok: TONES.ok, pendiente: TONES.warn, vencido: TONES.bad } as const;
/** Prototype `.passenger-sheet`: headers on one line and «N.º» frozen on the left with the frozen divider. */
const sheetFrame = "min-w-0 [&_th]:whitespace-nowrap [&_:is(th,td):first-child]:sticky [&_:is(th,td):first-child]:left-0 " +
  "[&_:is(th,td):first-child]:min-w-[42px] [&_:is(th,td):first-child]:border-r-2 [&_:is(th,td):first-child]:border-r-mt-grid-frozen-divider " +
  "[&_td:first-child]:z-[1] [&_td:first-child]:bg-white [&_th:first-child]:z-20";
const noteTime = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });
const dash = (value: string | null | undefined) => value?.trim() || "—";

function reservationStatus(booking: BookingView, passenger: BookingView["passengers"][number]) {
  if (booking.status === "anulada") return `Anulada · ${booking.cancelReason ?? ""}`;
  if (passenger.status === "anulado") return `Pasajero anulado · ${passenger.cancelReason ?? ""}`;
  return dash(booking.reservationStatus);
}

function Thumbnail({ item, onView }: { item: Attachment; onView: () => void }) {
  return (
    <button type="button" onClick={onView}
      className="grid w-full cursor-pointer overflow-hidden rounded-[9px] border border-mt-border bg-white text-left transition-colors hover:border-mt-blue">
      <SafeImage src={item.url} alt="" className="h-[118px] w-full object-cover object-top" />
      <span className="p-[7px] text-xs text-mt-ink wrap-anywhere">{item.name}</span>
    </button>
  );
}

export function PassengerBoard({ detail, canWrite }: { detail: DepartureDetail; canWrite: boolean }) {
  const { row, notes, attachments, attachmentsUnavailable } = detail;
  const bookings = detail.bookings ?? [];
  const [editing, setEditing] = useState<{ booking?: BookingView; completing?: boolean } | null>(null);
  const [returning, setReturning] = useState<BookingView | null>(null);
  const [image, setImage] = useState<Attachment | null>(null);
  const today = todayIn("America/Lima");
  const [note] = notes;
  const [latest] = attachments;
  const active = bookings.filter(({ status, kind }) => status === "activa" && kind === "reserva").length;
  const holds = bookings.filter(({ kind }) => kind === "separacion");
  const entries = bookings.flatMap((booking) => {
    // The pencil goes on the first active passenger, or on the first row of an active booking whose passengers were all cancelled.
    const editable = booking.status === "activa" ? booking.passengers.find(({ status }) => status === "activo") ?? booking.passengers[0] : undefined;
    return booking.passengers.map((passenger) => ({ booking, passenger, editable: canWrite && passenger === editable }));
  });
  const advisors = bookings.flatMap(({ advisor }) => advisor ? [advisor] : []);

  return (
    <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_250px]">
      <Panel title="Registro de pasajeros" subtitle={`${active} ${active === 1 ? "reserva" : "reservas"} · ${row.sold} PAX vendidos`}
        actions={canWrite && (
          <button type="button" className={buttonPrimary} onClick={() => setEditing({})}><CirclePlus size={16} aria-hidden="true" /> Registrar reserva</button>
        )}>
        {holds.length > 0 && (
          <ul aria-label="Separaciones" className="divide-y divide-mt-border border-y border-mt-border bg-mt-canvas">
            {holds.map((hold) => (
              <li key={hold.id} className="flex flex-wrap items-center gap-3 px-[15px] py-2 text-sm">
                <div className="min-w-32 flex-1 wrap-anywhere">
                  <strong className="block text-mt-ink">{hold.agency}</strong>
                  <span className="text-xs text-mt-secondary">Asesor · {dash(hold.advisor)}</span>
                </div>
                <div className="min-w-36 flex-1 wrap-anywhere">
                  <strong className="block text-mt-ink">{hold.heldSeats} {hold.heldSeats === 1 ? "silla separada" : "sillas separadas"}</strong>
                  <span className="text-xs text-mt-secondary">{hold.status === "activa" ? dash(hold.reservationStatus) : `Devuelta · ${dash(hold.cancelReason)}`}</span>
                </div>
                {canWrite && hold.status === "activa" && (
                  <div role="group" aria-label={`Separación de ${hold.agency}`} className="flex gap-1.5">
                    <button type="button" className={buttonSecondary} onClick={() => setEditing({ booking: hold })}>Editar</button>
                    <button type="button" className={buttonSecondary} onClick={() => setEditing({ booking: hold, completing: true })}>Completar con pasajeros</button>
                    <button type="button" className={buttonSecondary} onClick={() => setReturning(hold)}>Devolver</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {entries.length > 0 && (
          <div className={sheetFrame}><Sheet label="Lista de pasajeros" headers={HEADERS}>
            {entries.map(({ booking, passenger, editable }, index) => {
              const cancelled = booking.status === "anulada" || passenger.status === "anulado";
              return (
                <tr key={passenger.id} className={`mt-excel-data-row whitespace-nowrap ${cancelled ? "text-mt-muted" : ""}`}>
                  <td className={`${cell} text-center font-bold text-mt-secondary`}>{index + 1}</td>
                  <td className={cell}>{dash(booking.advisor ?? passenger.advisor)}</td>
                  <td className={cell}>{dash(booking.externalId)}</td>
                  <td className={cell}>
                    <div className="flex items-center gap-[5px]">
                      <strong className={cancelled ? "font-semibold line-through" : ""}>{passenger.name}</strong>
                      {editable && (
                        <button type="button" onClick={() => setEditing({ booking })} aria-label={`Editar reserva de ${passenger.name}`} title="Editar reserva"
                          className="-my-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-mt-muted transition-colors hover:bg-mt-blue-soft hover:text-mt-blue">
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className={cell}>{dash(passenger.title)}</td>
                  <td className={cell}>{formatDate(passenger.birthDate)}</td>
                  <td className={`${cell} text-center`}>{ageOn(passenger.birthDate, today) ?? "—"}</td>
                  <td className={cell}>
                    {passenger.documents.length ? passenger.documents.map(({ type, number, expiresOn, status }) => (
                      <div key={type} className="flex items-center gap-1.5 py-0.5">
                        {DOCUMENT_LABELS[type]} {dash(number)}
                        {expiresOn && <span className="text-xs text-mt-secondary">Vence {formatDate(expiresOn)}</span>}
                        <span className={`${badge} ${DOCUMENT_TONES[status]}`}>{DOCUMENT_STATUS[status]}</span>
                      </div>
                    )) : "—"}
                  </td>
                  <td className={cell}>{dash(passenger.room)}</td>
                  <td className={cell}>{dash(booking.agency)}</td>
                  <td className={cell}>{dash(booking.agencyCity)}</td>
                  <td className={`${cell} max-w-60 min-w-36 whitespace-pre-wrap wrap-anywhere`}>{reservationStatus(booking, passenger)}</td>
                  <td className={cell}>
                    <span className={`${badge} ${passenger.assistCard === "emitida" ? TONES.ok : TONES.warn}`}>{ASSIST_CARD_LABELS[passenger.assistCard]}</span>
                  </td>
                </tr>
              );
            })}
          </Sheet></div>
        )}
        {!entries.length && !holds.length && <Empty>Todavía no hay reservas en esta salida.</Empty>}
      </Panel>
      <Panel title="Notas e imágenes">
        <div className="grid gap-2 px-[15px] pb-[15px]">
          {note && (
            <div className="rounded-xl border border-mt-border bg-mt-canvas p-[11px] text-sm">
              <p className="whitespace-pre-wrap wrap-anywhere">{note.body}</p>
              <small className="text-xs text-mt-secondary">{noteTime.format(new Date(note.createdAt))}</small>
            </div>
          )}
          {latest && <Thumbnail item={latest} onView={() => setImage(latest)} />}
          {attachmentsUnavailable && <p role="status" className="text-sm text-mt-muted">Las imágenes no están disponibles en este momento.</p>}
          {!note && !latest && !attachmentsUnavailable && <p className="text-sm text-mt-muted">Todavía no hay materiales adjuntos.</p>}
          <div><Link href={detailPath(row.departureId, "notas")} className={buttonSecondary}>Gestionar notas e imágenes</Link></div>
        </div>
      </Panel>
      {canWrite && editing && <BookingEditor row={row} {...editing} advisors={advisors} onClose={() => setEditing(null)} />}
      {canWrite && returning && <CancelDialog target={{
        kind: "booking", id: returning.id, version: returning.version,
        label: `Devolver separación de ${returning.agency} · ${returning.heldSeats} ${returning.heldSeats === 1 ? "silla" : "sillas"}`,
      }} onClose={() => setReturning(null)} onDone={() => setReturning(null)} />}
      {image && renderAttachmentDialog(image, () => setImage(null))}
    </div>
  );
}
