"use client";

/**
 * BookingEditor — «Registrar reserva» / «Editar reserva» (spec 019 §2; prototype operaciones-next/components/editors.tsx
 * `BookingEditor` and `BookingPassenger`).
 *
 * Props:
 * - `row` (OperationRow): the departure; `departureVersion` guards a new booking (ADR-005).
 * - `booking?` (BookingView): the active booking to edit, from `departureDetail` (only with `bookings.view`).
 * - `advisors?` (string[]): advisor names already used, offered as suggestions.
 * - `onClose()`: unmounts the dialog (after a save, a conflict or a cancellation too).
 *
 * - `completing`: convert a hold into a reservation with one draft per held seat.
 * Saved passengers and the booking are cancelled with a reason through `CancelDialog`, never removed (R5, D5);
 * «Quitar pasajero» only drops a passenger block that was not saved yet.
 */
import { useRouter } from "next/navigation";
import { Ban, Plus, Trash2 } from "lucide-react";
import { useState, type ComponentPropsWithoutRef, type FormEvent, type ReactNode } from "react";
import { todayIn } from "../../../../lib/content/time";
import type { PassengerDocument } from "../../../../lib/operations/bookings";
import type { DepartureDetail } from "../../../../lib/operations/detail";
import type { OperationRow } from "../../../../lib/operations/rows";
import { AdminDialog } from "../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field as fieldClass, segmented, segmentedItem } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { formatDate } from "../consolidado/_consolidado/model";
import { completeSeparationAction, saveBookingAction, updateSeparationAction } from "../salidas/[id]/[[...vista]]/actions";
import { BOOKING_ERRORS, CancelDialog, CONFLICT_TOAST, type CancelTarget } from "./cancel-dialog";

export type BookingView = NonNullable<DepartureDetail["bookings"]>[number];
type PassengerView = BookingView["passengers"][number];
const DOCUMENT_TYPES = ["dni", "pasaporte", "carnet_extranjeria"] as const;
export const DOCUMENT_LABELS = { dni: "DNI", pasaporte: "Pasaporte", carnet_extranjeria: "Carnet de extranjería" } as const;

/** Prototype `passengerTitles`, `passportStatusLabels` and `assistCardLabels` over the 016 enums. */
const PASSENGER_TITLES = ["MR", "MRS", "CHD", "INF"] as const satisfies readonly NonNullable<PassengerView["title"]>[];
export const DOCUMENT_STATUS = { pendiente: "Pendiente", ok: "OK", vencido: "Vencido" } as const satisfies Record<PassengerDocument["status"], string>;
export const ASSIST_CARD_LABELS = { pendiente: "Pendiente", emitida: "Emitido" } as const satisfies Record<PassengerView["assistCard"], string>;

/** Whole years on `on` (prototype `passengerAge`); null for a missing date or one after `on`. */
export function ageOn(birth: string | null, on: string): number | null {
  if (!birth || !/^\d{4}-\d{2}-\d{2}$/.test(birth) || birth > on) return null;
  return Number(on.slice(0, 4)) - Number(birth.slice(0, 4)) - (on.slice(5) < birth.slice(5) ? 1 : 0);
}

const PASSENGER_FIELDS = ["name", "title", "birthDate", "room", "assistCard"] as const;
type PassengerDraft = Record<(typeof PASSENGER_FIELDS)[number], string> &
  { key: string; saved: PassengerView | null; documents: PassengerDocument[] };
type BookingDraft = Record<"advisor" | "agency" | "agencyCity" | "externalId" | "bookedOn" | "reservationStatus", string>;

const FORM_ID = "booking-editor";
const labelClass = "grid min-w-0 content-start gap-1 text-xs font-bold text-mt-secondary";
const text = (value: string) => value.trim() || null;

const draftOf = (passenger: PassengerView | null): PassengerDraft => {
  return {
    key: passenger?.id ?? `new-${crypto.randomUUID()}`, saved: passenger,
    name: passenger?.name ?? "", title: passenger?.title ?? "", birthDate: passenger?.birthDate ?? "",
    documents: passenger?.documents ?? [], room: passenger?.room ?? "",
    assistCard: passenger?.assistCard ?? "pendiente",
  };
};

function passengerFields(draft: PassengerDraft) {
  const changed = draft.saved ? draft.documents !== draft.saved.documents : draft.documents.length > 0;
  return {
    name: draft.name.trim(), title: (draft.title || null) as PassengerView["title"], birthDate: draft.birthDate || null,
    room: text(draft.room), assistCard: draft.assistCard as PassengerView["assistCard"],
    ...(changed && { documents: draft.documents.map((item) => ({ ...item, number: text(item.number ?? "") })) }),
  };
}

/** A labelled `<input>`, or the labelled control passed as children (`<select>`, `<textarea>`). */
function Field(props: ComponentPropsWithoutRef<"input"> & { label: string; children?: ReactNode }) {
  const { label, className, children, ...input } = props;
  const control = children ?? <input {...input} className={fieldClass} />;
  return <label className={className ? `${labelClass} ${className}` : labelClass}>{label}{control}</label>;
}

function PassengerBlock({ draft, index, travelDate, today, onChange, onDocuments, onRemove, onCancel }: {
  draft: PassengerDraft;
  index: number;
  travelDate: string;
  today: string;
  onChange: (key: (typeof PASSENGER_FIELDS)[number]) => (event: { target: { value: string } }) => void;
  onDocuments: (documents: PassengerDocument[]) => void;
  onRemove?: () => void;
  onCancel?: () => void;
}) {
  const name = (key: string) => `${key}:${draft.key}`;
  return (
    <fieldset className="rounded-xl border border-mt-border px-3 pt-1 pb-3">
      <legend className="px-1 text-xs font-bold text-mt-muted">Pasajero {index + 1}</legend>
      <div className="grid grid-cols-3 gap-x-2.5 gap-y-2">
        <Field label="Nombre y apellido" name={name("name")} className="col-span-full" maxLength={100} required value={draft.name} onChange={onChange("name")} />
        <Field label="Título">
          <select name={name("title")} className={fieldClass} value={draft.title} onChange={onChange("title")}>
            <option value="">Seleccionar</option>
            {PASSENGER_TITLES.map((title) => <option key={title} value={title}>{title}</option>)}
          </select>
        </Field>
        <Field label="Fecha de nacimiento" name={name("birthDate")} id={name("birthDate")} type="date" max={travelDate} value={draft.birthDate} onChange={onChange("birthDate")} />
        <div className={labelClass}>
          Edad actual
          <output aria-label="Edad actual" htmlFor={name("birthDate")} className="flex min-h-11 items-center text-sm font-bold text-mt-ink">{ageOn(draft.birthDate, today) ?? "—"}</output>
        </div>
        <Field label="Acomodación" name={name("room")} maxLength={80} placeholder="Ej. Doble o triple" value={draft.room} onChange={onChange("room")} />
        <Field label="AssistCard">
          <select name={name("assistCard")} className={fieldClass} value={draft.assistCard} onChange={onChange("assistCard")}>
            {Object.entries(ASSIST_CARD_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </Field>
        {onRemove && (
          <div className="flex items-end">
            <button type="button" className={buttonSecondary} onClick={onRemove}><Trash2 className="size-3.5" aria-hidden="true" />Quitar pasajero</button>
          </div>
        )}
        {onCancel && (
          <div className="flex items-end">
            <button type="button" className={buttonSecondary} onClick={onCancel} aria-label={`Anular pasajero ${draft.saved?.name}`}>
              <Ban className="size-3.5" aria-hidden="true" />Anular pasajero
            </button>
          </div>
        )}
        <fieldset className="col-span-full grid gap-2 rounded-lg border border-mt-border px-3 pb-2">
          <legend className="px-1 text-xs font-bold text-mt-secondary">Documentos</legend>
          {DOCUMENT_TYPES.map((type) => {
            const item = draft.documents.find((entry) => entry.type === type);
            const label = DOCUMENT_LABELS[type];
            const update = (changes: Partial<PassengerDocument>) =>
              onDocuments(draft.documents.map((entry) => entry === item ? { ...entry, ...changes } : entry));
            return (
              <div key={type} role="group" aria-label={label} className="grid grid-cols-[1fr_1fr_1fr_10rem] items-end gap-2">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-mt-ink">
                  <input type="checkbox" name={name(type)} checked={!!item} className="size-4 shrink-0 accent-mt-blue"
                    onChange={() => onDocuments(item ? draft.documents.filter((entry) => entry !== item)
                      : [...draft.documents, { type, number: null, status: "pendiente", expiresOn: null }])} />
                  {label}
                </label>
                {item && <>
                  <Field label="N.º" name={name(`${type}:number`)} maxLength={35} value={item.number ?? ""}
                    onChange={(event) => update({ number: event.target.value })} />
                  <Field label="Estatus">
                    <select name={name(`${type}:status`)} className={fieldClass} value={item.status}
                      onChange={(event) => update({ status: event.target.value as PassengerDocument["status"] })}>
                      {Object.entries(DOCUMENT_STATUS).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
                    </select>
                  </Field>
                  {type === "pasaporte" && <Field label="Vencimiento" name={name(`${type}:expiresOn`)} type="date"
                    value={item.expiresOn ?? ""} onChange={(event) => update({ expiresOn: event.target.value || null })} />}
                </>}
              </div>
            );
          })}
        </fieldset>
      </div>
    </fieldset>
  );
}

export function BookingEditor({ row, booking, completing = false, advisors = [], onClose }: {
  row: OperationRow;
  booking?: BookingView;
  completing?: boolean;
  advisors?: readonly string[];
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const today = todayIn("America/Lima");
  const [separating, setSeparating] = useState(!completing && booking?.kind === "separacion");
  const [seats, setSeats] = useState(String(booking?.heldSeats ?? 1));
  const maxSeats = row.available + (booking?.heldSeats ?? 0);
  const [details, setDetails] = useState<BookingDraft>(() => ({
    advisor: booking?.advisor ?? "", agency: booking?.agency ?? "", agencyCity: booking?.agencyCity ?? "",
    externalId: booking?.externalId ?? "", bookedOn: booking?.bookedOn ?? (booking ? "" : today), reservationStatus: booking?.reservationStatus ?? "",
  }));
  const [drafts, setDrafts] = useState<PassengerDraft[]>(() => {
    if (completing) return Array.from({ length: booking?.heldSeats ?? 1 }, () => draftOf(null));
    const active = booking?.passengers.filter(({ status }) => status === "activo") ?? [];
    return booking ? active.map(draftOf) : [draftOf(null)];
  });
  const [cancel, setCancel] = useState<CancelTarget | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const setDetail = (key: keyof BookingDraft) => (event: { target: { value: string } }) =>
    setDetails((previous) => ({ ...previous, [key]: event.target.value }));
  const setPassenger = (draftKey: string, changes: Partial<PassengerDraft>) =>
    setDrafts((previous) => previous.map((draft) => draft.key === draftKey ? { ...draft, ...changes } : draft));

  function save() {
    const agency = details.agency.trim();
    if (!agency) throw new Error("Completa la agencia.");
    const header = {
      advisor: text(details.advisor), agency, agencyCity: text(details.agencyCity), reservationStatus: text(details.reservationStatus),
    };
    const departure = { departureId: row.departureId, departureVersion: row.departureVersion };
    if (separating) {
      const heldSeats = Number(seats);
      if (maxSeats < 1) throw new Error("No hay sillas disponibles para separar.");
      if (!Number.isInteger(heldSeats) || heldSeats < 1 || heldSeats > maxSeats) throw new Error(`Indica una cantidad entera entre 1 y ${maxSeats}.`);
      return booking
        ? updateSeparationAction({ bookingId: booking.id, version: booking.version, ...header, heldSeats })
        : saveBookingAction({ ...departure, kind: "separacion", ...header, heldSeats });
    }
    if (!completing && !details.bookedOn) throw new Error("Completa la fecha de reserva.");
    const fields = { ...header, externalId: text(details.externalId), bookedOn: details.bookedOn };
    const passengers = drafts.map((draft) => {
      const values = passengerFields(draft);
      if (!values.name) throw new Error("Completa el nombre de cada pasajero.");
      if (values.birthDate && ageOn(values.birthDate, row.date) === null) throw new Error(`Revisa la fecha de nacimiento de ${values.name}.`);
      return { draft, values };
    });
    if (!booking || completing) {
      const travelers = passengers.map(({ values }) => values);
      return booking
        ? completeSeparationAction({ bookingId: booking.id, version: booking.version, externalId: fields.externalId, passengers: travelers })
        : saveBookingAction({ ...departure, ...fields, passengers: travelers });
    }
    return saveBookingAction({
      departureId: row.departureId, bookingId: booking.id, bookingVersion: booking.version, ...fields,
      passengers: passengers.flatMap(({ draft: { saved }, values }) => {
        if (!saved) return [values];
        const unchanged = !values.documents && PASSENGER_FIELDS.every((key) => values[key] === saved[key]);
        return unchanged ? [] : [{ passengerId: saved.id, version: saved.version, ...values }];
      }),
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    let request: ReturnType<typeof saveBookingAction>;
    try {
      request = save();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : BOOKING_ERRORS.failure);
      return;
    }
    setError("");
    setPending(true);
    const result = await request.catch(() => null);
    setPending(false);
    if (result && "ok" in result) {
      toast(separating ? "Separación guardada." : "Reserva guardada.");
      router.refresh();
      onClose();
    } else if (result?.error === "conflict") {
      toast(CONFLICT_TOAST, "warning");
      router.refresh();
      onClose();
    } else if (separating && result?.error === "validation") {
      setError("Revisa los datos, el estado de la salida y las sillas disponibles.");
    } else setError(result ? BOOKING_ERRORS[result.error] : BOOKING_ERRORS.failure);
  }

  const firstName = booking?.passengers.find(({ status }) => status === "activo")?.name;
  return (
    <AdminDialog title={completing ? "Completar con pasajeros" : `${booking ? "Editar" : "Registrar"} ${separating ? "separación" : "reserva"}`}
      description={`${row.programName} · ${formatDate(row.date)}`} size="lg"
      busy={pending} onClose={onClose}
      footer={<>
        {error && <p role="alert" className="me-auto self-center text-sm text-rose-700">{error}</p>}
        {booking?.kind === "reserva" && (
          <button type="button" className={`${buttonSecondary} ${error ? "" : "me-auto"}`} disabled={pending}
            onClick={() => setCancel({ kind: "booking", id: booking.id, version: booking.version, label: [booking.agency, firstName].filter(Boolean).join(" · ") })}>
            <Ban className="size-3.5" aria-hidden="true" />Anular reserva
          </button>
        )}
        <button type="button" className={buttonSecondary} onClick={onClose} disabled={pending}>Cancelar</button>
        <button type="submit" form={FORM_ID} className={buttonPrimary} disabled={pending}>{pending ? "Guardando…" : separating ? "Guardar separación" : "Guardar reserva"}</button>
      </>}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="grid gap-3">
        {!booking && <fieldset className="flex items-center gap-3" disabled={pending}>
          <legend className="float-left mr-3 text-sm font-bold text-mt-secondary">Tipo de registro</legend>
          <div className={segmented}>
            {["Reserva", "Separación"].map((label, index) => (
              <button key={label} type="button" className={segmentedItem} aria-pressed={separating === (index === 1)}
                onClick={() => { setSeparating(index === 1); setError(""); }}>{label}</button>
            ))}
          </div>
        </fieldset>}
        <div className="grid grid-cols-3 gap-x-2.5 gap-y-2">
          <Field label="Asesor" name="advisor" list={`${FORM_ID}-advisors`} placeholder="Nombre del asesor" maxLength={80}
            value={details.advisor} onChange={setDetail("advisor")} readOnly={completing} data-initial-focus={!completing || undefined} />
          <Field label="Agencia" name="agency" maxLength={80} required value={details.agency} onChange={setDetail("agency")} readOnly={completing} />
          <Field label="Ciudad de la agencia" name="agencyCity" maxLength={80} value={details.agencyCity} onChange={setDetail("agencyCity")} readOnly={completing} />
          {separating
            ? <Field label="Sillas a separar" name="heldSeats" type="number" min={1} max={maxSeats} required value={seats} onChange={(event) => setSeats(event.target.value)} />
            : <Field label="N.º ID" name="externalId" maxLength={50} value={details.externalId} onChange={setDetail("externalId")} data-initial-focus={completing || undefined} />}
          {!separating && !completing && <Field label="Fecha de reserva" name="bookedOn" type="date" required value={details.bookedOn} onChange={setDetail("bookedOn")} />}
          <Field label="Estado de reserva" className={separating || completing ? "col-span-2" : undefined}>
            <textarea name="reservationStatus" className={fieldClass} rows={2} maxLength={500} placeholder="Ej. Pago confirmado" readOnly={completing}
              value={details.reservationStatus} onChange={setDetail("reservationStatus")} />
          </Field>
        </div>
        <datalist id={`${FORM_ID}-advisors`}>
          {[...new Set(advisors)].sort((a, b) => a.localeCompare(b, "es")).map((name) => <option key={name} value={name} />)}
        </datalist>
        {!separating && <>
          <p aria-live="polite" className="text-sm text-mt-muted"><strong className="text-mt-ink">{drafts.length} PAX en la reserva.</strong> Cada pasajero cuenta como 1 PAX.</p>
          <div className="grid gap-2">
            {drafts.map((draft, index) => (
              <PassengerBlock key={draft.key} draft={draft} index={index} travelDate={row.date} today={today}
                onChange={(key) => (event) => setPassenger(draft.key, { [key]: event.target.value })}
                onDocuments={(documents) => setPassenger(draft.key, { documents })}
                onRemove={!draft.saved && drafts.length > 1 ? () => setDrafts((previous) => previous.filter(({ key }) => key !== draft.key)) : undefined}
                onCancel={draft.saved ? () => setCancel({ kind: "passenger", id: draft.saved!.id, version: draft.saved!.version, label: draft.saved!.name }) : undefined} />
            ))}
          </div>
          <button type="button" className={`${buttonSecondary} justify-self-start`} onClick={() => setDrafts((previous) => [...previous, draftOf(null)])}>
            <Plus className="size-4" aria-hidden="true" />Agregar pasajero
          </button>
        </>}
      </form>
      {cancel && <CancelDialog target={cancel} onClose={() => setCancel(null)} onDone={onClose} />}
    </AdminDialog>
  );
}
