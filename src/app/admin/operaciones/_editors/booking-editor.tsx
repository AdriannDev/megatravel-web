"use client";

/**
 * BookingEditor — «Registrar reserva» / «Editar reserva» (spec 019 §2; prototype operaciones-next/components/editors.tsx
 * `BookingEditor` and `BookingPassenger`).
 *
 * Props:
 * - `row` (OperationRow): the departure.
 * - `booking?` (BookingView): the active booking to edit, from `departureDetail` (only with `bookings.view`).
 * - `onClose()`: unmounts the dialog (after a save or a cancellation).
 *
 * - `completing`: convert a hold into a reservation with one draft per held seat.
 * Saved passengers and the booking are cancelled with a reason through `CancelDialog`, never removed (R5, D5);
 * «Quitar pasajero» only drops a passenger block that was not saved yet.
 */
import { useRouter } from "next/navigation";
import { Ban, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type FormEvent, type ReactNode } from "react";
import { todayIn } from "../../../../lib/content/time";
import type { BookingListItem, BookingListKind } from "../../../../lib/operations/booking-lists";
import { validateBookingField, type BookingFieldErrors } from "../../../../lib/operations/booking-validation";
import type { PassengerDocument } from "../../../../lib/operations/bookings";
import type { DepartureDetail } from "../../../../lib/operations/detail";
import type { OperationRow } from "../../../../lib/operations/rows";
import { AdminDialog } from "../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field as fieldClass, segmented, segmentedItem } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { formatDate } from "../consolidado/_consolidado/model";
import { completeSeparationAction, createBookingListItemAction, searchBookingListAction, saveBookingAction, updateSeparationAction } from "../salidas/[id]/[[...vista]]/actions";
import { BOOKING_ERRORS, CancelDialog, type CancelTarget } from "./cancel-dialog";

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

type FormErrors = BookingFieldErrors & { bookedOn?: string; [key: `birthDate:${string}`]: string | undefined };
const displayedDocument = (draft: PassengerDraft) => draft.documents.find(({ type }) => type === "pasaporte") ?? draft.documents[0];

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

function errorProps(name?: string, error?: string) {
  return error && name ? { "aria-invalid": true, "aria-describedby": `${name}-error` } as const : {};
}

function BookingPicker({ kind, value, required, changed, error, onChange }: {
  kind: BookingListKind;
  value: string;
  required: boolean;
  changed?: boolean;
  error?: string;
  onChange: (value: string, id: string | null) => void;
}) {
  const label = kind === "agency" ? "Agencia" : "Asesor";
  const listId = `${FORM_ID}-${kind}`;
  const request = useRef(0);
  const [items, setItems] = useState<BookingListItem[]>([]);
  const [candidate, setCandidate] = useState("");
  const [active, setActive] = useState(-1);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState<"search" | "create" | null>(null);
  const options = items.map(({ name }) => name);
  if (candidate) options.push(`${kind === "agency" ? "Crear agencia nueva" : "Crear asesor nuevo"}: ${candidate}`);
  const open = options.length > 0;
  const message = problem || error;

  function close() {
    request.current++;
    setItems([]);
    setCandidate("");
    setActive(-1);
    setBusy(null);
  }

  async function search(query: string) {
    close();
    setProblem("");
    if (!query.trim()) return;
    const current = request.current;
    setBusy("search");
    const result = await searchBookingListAction(kind, query).catch(() => null);
    if (current !== request.current) return;
    setBusy(null);
    if (!result || "error" in result) {
      setProblem(result?.error === "forbidden" ? BOOKING_ERRORS.forbidden : "No se pudo buscar. Vuelve a intentarlo.");
      return;
    }
    setItems(result.items);
    if (!result.exact) {
      const invalid = validateBookingField(kind, result.candidateName);
      if (invalid) setProblem(invalid);
      else setCandidate(result.candidateName);
    }
  }

  async function select(index: number) {
    close();
    let item = items[index];
    if (!item) {
      const current = request.current;
      setBusy("create");
      const result = await createBookingListItemAction(kind, candidate).catch(() => null);
      if (current !== request.current) return;
      setBusy(null);
      if (!result || "error" in result) {
        setProblem(result?.error === "forbidden" ? BOOKING_ERRORS.forbidden : "No se pudo crear. Revisa el nombre e inténtalo de nuevo.");
        return;
      }
      item = result.item;
    }
    setProblem("");
    onChange(item.name, item.id);
  }

  return (
    <div className={labelClass} data-concurrent-change={changed || undefined}>
      <label htmlFor={kind}>{label}{!required && " (opcional)"}</label>
      {changed && <span className="text-amber-800">Cambio reciente</span>}
      <div className="relative">
        <input id={kind} name={kind} value={value} maxLength={80} required={required} autoComplete="off"
          role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined} {...errorProps(kind, message)}
          data-initial-focus={kind === "agency" || undefined} placeholder={kind === "agency" ? "Buscar agencia" : "Buscar asesor"}
          className={fieldClass}
          onChange={(event) => {
            const query = event.target.value;
            onChange(query, null);
            void search(query);
          }}
          onBlur={() => { if (busy !== "create") close(); }}
          onClick={() => { if (!open && !busy) void search(value); }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && (open || busy)) {
              event.preventDefault();
              close();
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!open) {
                if (!busy) void search(value);
                return;
              }
              const next = event.key === "ArrowDown" ? (active + 1) % options.length : active <= 0 ? options.length - 1 : active - 1;
              setActive(next);
              event.currentTarget?.ownerDocument.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
            } else if (event.key === "Enter" && (open || busy)) {
              event.preventDefault();
              if (open) void select(Math.max(0, active));
            }
          }} />
        {open && <ul role="listbox" id={listId} aria-label={label}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-56 overflow-y-auto rounded-lg border border-mt-border bg-white p-1 text-sm text-mt-ink shadow-md">
          {options.map((option, index) => (
            <li key={items[index]?.id ?? "create"} id={`${listId}-${index}`} role="option" aria-selected={active === index}
              className="cursor-pointer rounded-md px-3 py-2 wrap-anywhere hover:bg-mt-canvas aria-selected:bg-mt-grid-hover"
              onMouseDown={(event) => event.preventDefault()} onClick={() => void select(index)}>{option}</li>
          ))}
        </ul>}
      </div>
      {busy && <span role="status">{busy === "create" ? "Creando…" : "Buscando…"}</span>}
      {message && <span id={`${kind}-error`} className="text-rose-700">{message}</span>}
    </div>
  );
}

/** A labelled `<input>`, or the labelled control passed as children (`<select>`, `<textarea>`). */
function Field(props: ComponentPropsWithoutRef<"input"> & { label: string; error?: string; children?: ReactNode; changed?: boolean }) {
  const { label, className, children, changed, error, ...input } = props;
  const control = children ?? <input {...input} {...errorProps(input.name, error)} className={fieldClass} />;
  return <label className={className ? `${labelClass} ${className}` : labelClass} data-concurrent-change={changed || undefined}>{label}{changed && <span className="text-amber-800">Cambio reciente</span>}{control}
    {error && <span className="text-rose-700" id={`${input.name}-error`}>{error}</span>}
  </label>;
}

function PassengerBlock({ draft, current, errors, index, travelDate, today, onChange, onDocuments, onRemove, onCancel }: {
  draft: PassengerDraft;
  errors: FormErrors;
  current?: PassengerView;
  index: number;
  travelDate: string;
  today: string;
  onChange: (key: (typeof PASSENGER_FIELDS)[number]) => (event: { target: { value: string } }) => void;
  onDocuments: (documents: PassengerDocument[]) => void;
  onRemove?: () => void;
  onCancel?: () => void;
}) {
  const name = (key: string) => `${key}:${draft.key}`;
  const item = displayedDocument(draft);
  const typeError = errors[`passengers.${index}.documentType`];
  const numberError = errors[`passengers.${index}.documentNumber`];
  const changed = (key: (typeof PASSENGER_FIELDS)[number]) => current && current[key] !== draft.saved?.[key];
  const currentDoc = current?.documents.find(({ type }) => type === item?.type);
  const openedDoc = draft.saved?.documents.find(({ type }) => type === item?.type);
  const documentTypes = (documents: PassengerDocument[]) => documents.map(({ type }) => type).join(",");
  const others = draft.documents.filter((entry) => entry !== item).map(({ type }) => DOCUMENT_LABELS[type]);
  return (
    <fieldset className="rounded-xl border border-mt-border px-3 pt-1 pb-3">
      <legend className="px-1 text-xs font-bold text-mt-muted">Pasajero {index + 1}</legend>
      <div className="grid grid-cols-3 gap-x-2.5 gap-y-2">
        <Field label="Nombre y apellido" error={errors[`passengers.${index}.name`]} changed={changed("name")} name={name("name")} className="col-span-full" maxLength={100} required value={draft.name} onChange={onChange("name")} />
        <Field label="Título" changed={changed("title")}>
          <select name={name("title")} className={fieldClass} value={draft.title} onChange={onChange("title")}>
            <option value="">Seleccionar</option>
            {PASSENGER_TITLES.map((title) => <option key={title} value={title}>{title}</option>)}
          </select>
        </Field>
        <Field label="Fecha de nacimiento" error={errors[`birthDate:${draft.key}`]} changed={changed("birthDate")} name={name("birthDate")} id={name("birthDate")} type="date" max={travelDate} value={draft.birthDate} onChange={onChange("birthDate")} />
        <div className={labelClass}>
          Edad actual
          <output aria-label="Edad actual" htmlFor={name("birthDate")} className="flex min-h-11 items-center text-sm font-bold text-mt-ink">{ageOn(draft.birthDate, today) ?? "—"}</output>
        </div>
        <Field label="Acomodación" changed={changed("room")} name={name("room")} maxLength={80} placeholder="Ej. Doble o triple" value={draft.room} onChange={onChange("room")} />
        <Field label="AssistCard" changed={changed("assistCard")}>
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
        <div className="col-span-full grid grid-cols-[1.3fr_1fr_1fr_10rem] gap-2">
          <Field label="Documento" name={name("document")} error={typeError} changed={current && documentTypes(current.documents) !== documentTypes(draft.saved?.documents ?? [])}>
            <select name={name("document")} required {...errorProps(name("document"), typeError)} className={fieldClass} value={item?.type ?? ""}
              onChange={(event) => {
                const type = DOCUMENT_TYPES.find((value) => value === event.target.value);
                onDocuments(type ? [{ type, number: null, status: "pendiente", expiresOn: null }] : []);
              }}>
              <option value="" disabled>Seleccionar</option>
              {DOCUMENT_TYPES.map((type) => <option key={type} value={type}>{DOCUMENT_LABELS[type]}</option>)}
            </select>
          </Field>
          {item && <>
            <Field label="N.º" changed={current && currentDoc?.number !== openedDoc?.number} name={name(`${item.type}:number`)}
              required error={numberError} inputMode={item.type === "dni" ? "numeric" : "text"}
              maxLength={item.type === "dni" ? 8 : 12} value={item.number ?? ""}
              onChange={(event) => {
                const value = event.target.value;
                const number = item.type === "dni" ? value.replace(/\D/g, "").slice(0, 8) : value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
                onDocuments([{ ...item, number }]);
              }} />
            <Field label="Estatus" changed={current && currentDoc?.status !== openedDoc?.status}>
              <select name={name(`${item.type}:status`)} className={fieldClass} value={item.status}
                onChange={(event) => onDocuments([{ ...item, status: event.target.value as PassengerDocument["status"] }])}>
                {Object.entries(DOCUMENT_STATUS).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
              </select>
            </Field>
            {item.type === "pasaporte" && <Field label="Vencimiento" changed={current && currentDoc?.expiresOn !== openedDoc?.expiresOn} name={name("pasaporte:expiresOn")} type="date"
              value={item.expiresOn ?? ""} onChange={(event) => onDocuments([{ ...item, expiresOn: event.target.value || null }])} />}
          </>}
          {others.length > 0 && (
            <p className="col-span-full text-sm text-mt-secondary">
              También tiene registrado: {others.join(", ")}. Si cambias el documento, quedará solo el elegido.
            </p>
          )}
        </div>
      </div>
    </fieldset>
  );
}

export function BookingEditor({ row, booking, completing = false, onClose }: {
  row: OperationRow;
  booking?: BookingView;
  completing?: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const today = todayIn("America/Lima");
  const [separating, setSeparating] = useState(!completing && booking?.kind === "separacion");
  const [seats, setSeats] = useState(String(booking?.heldSeats ?? 1));
  const [opened] = useState(booking);
  const [retry, setRetry] = useState<Record<string, number>>({});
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
  const setDetail = (key: keyof BookingDraft) => (event: { target: { value: string } }) => {
    const value = event.target.value;
    if (key !== "reservationStatus") clearError(key);
    setDetails((previous) => ({ ...previous, [key]: value }));
  };
  const setPassenger = (draftKey: string, changes: Partial<PassengerDraft>) =>
    setDrafts((previous) => previous.map((draft) => draft.key === draftKey ? { ...draft, ...changes } : draft));

  const findPassenger = (id: string) => booking?.passengers.find((passenger) => passenger.id === id);
  const versionOf = (id: string, original: number) => retry[id] === undefined
    ? original
    : (id === booking?.id ? booking.version : findPassenger(id)?.version) ?? original;
  const blocked = booking && (booking.status !== "activa" || booking.kind !== opened?.kind ||
    Object.entries(retry).some(([id, version]) => {
      if (booking.id === id) return booking.version === version;
      const current = findPassenger(id);
      return current?.status !== "activo" || current.version === version;
    }));
  const changed = (key: keyof BookingDraft | "heldSeats") => booking && opened &&
    retry[opened.id] !== undefined && booking[key] !== opened[key];

  const [errors, setErrors] = useState<FormErrors>({});
  const [agencyId, setAgencyId] = useState(opened?.agencyId ?? null);
  const [advisorId, setAdvisorId] = useState(opened?.advisorId ?? null);
  const form = useRef<HTMLFormElement>(null);
  const focusError = useRef(false);
  useEffect(() => {
    if (focusError.current) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    focusError.current = false;
  }, [errors]);

  function clearError(key: keyof FormErrors) {
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function validate() {
    const fields: FormErrors = {
      agency: validateBookingField("agency", agencyId ? details.agency : "", { required: true }),
      advisor: validateBookingField("advisor", details.advisor, { required: !separating }),
      agencyCity: validateBookingField("agencyCity", details.agencyCity),
    };
    if (!advisorId && details.advisor.trim()) fields.advisor ??= "Selecciona un asesor.";
    if (separating) {
      fields.heldSeats = validateBookingField("heldSeats", seats, { required: true });
      return fields;
    }
    fields.externalId = validateBookingField("externalId", details.externalId, { required: true });
    if (!completing && !details.bookedOn && (!opened || opened.bookedOn)) fields.bookedOn = "Completa la fecha de reserva.";
    if (!drafts.length) fields.passengers = "Agrega al menos un pasajero.";
    drafts.forEach((draft, index) => {
      const item = displayedDocument(draft);
      fields[`passengers.${index}.name`] = validateBookingField("name", draft.name, { required: true });
      fields[`passengers.${index}.documentType`] = validateBookingField("documentType", item?.type, { required: true });
      if (item) fields[`passengers.${index}.documentNumber`] = validateBookingField("documentNumber", item.number, { required: true, documentType: item.type });
      if (draft.birthDate && ageOn(draft.birthDate, row.date) === null) fields[`birthDate:${draft.key}`] = "Revisa la fecha de nacimiento de " + draft.name.trim() + ".";
    });
    return fields;
  }

  function save(agencyId: string) {
    const selected = { agencyId, advisorId, agencyCity: text(details.agencyCity) };
    const header = { ...selected, reservationStatus: text(details.reservationStatus) };
    const departure = { departureId: row.departureId };
    if (separating) {
      const heldSeats = Number(seats);
      if (!opened) return saveBookingAction({ ...departure, kind: "separacion", ...header, heldSeats });
      const patch = Object.fromEntries(Object.entries(header).filter(([key, value]) => value !== opened[key as keyof typeof header]));
      return updateSeparationAction({
        bookingId: opened.id, version: versionOf(opened.id, opened.version), ...patch,
        ...(heldSeats !== opened.heldSeats && { heldSeats }),
      });
    }
    const fields = { ...header, externalId: text(details.externalId), bookedOn: details.bookedOn || null };
    const passengers = drafts.map((draft) => ({ draft, values: passengerFields(draft) }));
    if (!opened || completing) {
      const travelers = passengers.map(({ values }) => values);
      return opened
        ? completeSeparationAction({ bookingId: opened.id, version: versionOf(opened.id, opened.version), externalId: fields.externalId,
            ...Object.fromEntries(Object.entries(selected).filter(([key, value]) => value !== opened[key as keyof typeof selected])), passengers: travelers })
        : saveBookingAction({ ...departure, ...fields, passengers: travelers });
    }
    const patch = Object.entries(fields).filter(([key, value]) => value !== opened[key as keyof typeof fields]);
    return saveBookingAction({
      ...departure, bookingId: opened.id, ...Object.fromEntries(patch),
      ...(patch.length > 0 && { bookingVersion: versionOf(opened.id, opened.version) }),
      passengers: passengers.flatMap<NonNullable<Parameters<typeof saveBookingAction>[0]["passengers"]>[number]>(({ draft: { saved }, values }) => {
        if (!saved) return [values];
        const changes = PASSENGER_FIELDS.filter((key) => values[key] !== saved[key]);
        if (!changes.length && !values.documents) return [];
        return [{
          passengerId: saved.id, version: versionOf(saved.id, saved.version),
          ...Object.fromEntries(changes.map((key) => [key, values[key]])),
          ...(values.documents && { documents: values.documents }),
        }];
      }),
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || blocked) return;
    const invalid = validate();
    setError("");
    if (!agencyId || Object.values(invalid).some(Boolean)) {
      focusError.current = true;
      setErrors(invalid);
      return;
    }
    setErrors({});
    setPending(true);
    const result = await save(agencyId).catch(() => null);
    setPending(false);
    router.refresh();
    if (result && "ok" in result) {
      toast(separating ? "Separación guardada." : "Reserva guardada.");
      onClose();
    } else if (result?.error === "conflict") {
      const record = result.conflict?.record ?? (opened ? "booking" : "departure");
      const id = result.conflict?.id ?? opened?.id;
      const original = record === "passenger" ? drafts.find(({ saved }) => saved?.id === id)?.saved : opened;
      if (original && id && record !== "departure") {
        const attempted = versionOf(id, original.version);
        setRetry((previous) => ({ ...previous, [id]: attempted }));
      }
      setError(record === "passenger" ? "Otra persona cambió este pasajero" :
        record === "departure" ? "Otra persona cambió esta salida" : BOOKING_ERRORS.conflict);
    } else if (result?.fields && Object.values(result.fields).some(Boolean)) {
      focusError.current = true;
      setErrors(result.fields);
    } else setError(result ? result.message ?? BOOKING_ERRORS[result.error] : BOOKING_ERRORS.failure);
  }

  const firstName = booking?.passengers.find(({ status }) => status === "activo")?.name;
  const cancelPassenger = cancel?.kind === "passenger" ? findPassenger(cancel.id) : undefined;
  const cancelTarget = cancel && (cancelPassenger ? {
    ...cancel, label: cancelPassenger.name, version: cancelPassenger.version,
    ...(cancelPassenger.status !== "activo" && { active: false, cancelReason: cancelPassenger.cancelReason }),
  } : cancel.kind === "booking" && booking ? {
    ...cancel, label: [booking.agency, firstName].filter(Boolean).join(" · "), version: booking.version,
    ...(booking.status !== "activa" && { active: false, cancelReason: booking.cancelReason }),
  } : cancel);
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
        <button type="submit" form={FORM_ID} className={buttonPrimary} disabled={pending || blocked}>{pending ? "Guardando…" : separating ? "Guardar separación" : "Guardar reserva"}</button>
      </>}>
      <form ref={form} id={FORM_ID} onSubmit={submit} noValidate className="grid gap-3">
        {!booking && <fieldset className="flex items-center gap-3" disabled={pending}>
          <legend className="float-left mr-3 text-sm font-bold text-mt-secondary">Tipo de registro</legend>
          <div className={segmented}>
            {["Reserva", "Separación"].map((label, index) => (
              <button key={label} type="button" className={segmentedItem} aria-pressed={separating === (index === 1)}
                onClick={() => { setSeparating(index === 1); setError(""); setErrors({}); }}>{label}</button>
            ))}
          </div>
        </fieldset>}
        <div className="grid grid-cols-3 gap-x-2.5 gap-y-2">
          <BookingPicker kind="agency" required value={details.agency} changed={changed("agency")} error={errors.agency}
            onChange={(agency, id) => {
              setAgencyId(id);
              setDetails((previous) => ({ ...previous, agency }));
              clearError("agency");
            }} />
          <BookingPicker kind="advisor" required={!separating} value={details.advisor} changed={changed("advisor")} error={errors.advisor}
            onChange={(advisor, id) => {
              setAdvisorId(id);
              setDetails((previous) => ({ ...previous, advisor }));
              clearError("advisor");
            }} />
          <Field label="Ciudad de la agencia" error={errors.agencyCity} changed={changed("agencyCity")} name="agencyCity" maxLength={80} value={details.agencyCity} onChange={setDetail("agencyCity")} />
          {separating
            ? <Field label="Sillas a separar" error={errors.heldSeats} changed={changed("heldSeats")} name="heldSeats" inputMode="numeric" maxLength={4} required value={seats}
                onChange={(event) => { if (/^\d{0,4}$/.test(event.target.value)) { clearError("heldSeats"); setSeats(event.target.value); } }} />
            : <Field label="N.º ID" error={errors.externalId} changed={changed("externalId")} name="externalId" inputMode="numeric" maxLength={20} required value={details.externalId}
                onChange={(event) => {
                  clearError("externalId");
                  const externalId = event.target.value.replace(/\D/g, "").slice(0, 20);
                  setDetails((previous) => ({ ...previous, externalId }));
                }} />}
          {!separating && !completing && <Field label="Fecha de reserva" error={errors.bookedOn} changed={changed("bookedOn")} name="bookedOn" type="date" required value={details.bookedOn} onChange={setDetail("bookedOn")} />}
          <Field label="Estado de reserva" changed={changed("reservationStatus")} className={separating || completing ? "col-span-2" : undefined}>
            <textarea name="reservationStatus" className={fieldClass} rows={2} maxLength={500} placeholder="Ej. Pago confirmado" readOnly={completing}
              value={details.reservationStatus} onChange={setDetail("reservationStatus")} />
          </Field>
        </div>
        {!separating && <>
          <p aria-live="polite" className="text-sm text-mt-muted"><strong className="text-mt-ink">{drafts.length} PAX en la reserva.</strong> Cada pasajero cuenta como 1 PAX.</p>
          <div className="grid gap-2">
            {drafts.map((draft, index) => (
              <PassengerBlock key={draft.key} draft={draft} index={index} errors={errors} travelDate={row.date} today={today}
                current={retry[draft.key] !== undefined ? findPassenger(draft.key) : undefined}
                onChange={(key) => (event) => {
                  if (key === "name") clearError(`passengers.${index}.name`);
                  if (key === "birthDate") clearError(`birthDate:${draft.key}`);
                  setPassenger(draft.key, { [key]: event.target.value });
                }}
                onDocuments={(documents) => {
                  clearError(`passengers.${index}.documentType`);
                  clearError(`passengers.${index}.documentNumber`);
                  setPassenger(draft.key, { documents });
                }}
                onRemove={!draft.saved && drafts.length > 1 ? () => { setErrors({}); setDrafts((previous) => previous.filter(({ key }) => key !== draft.key)); } : undefined}
                onCancel={draft.saved ? () => setCancel({ kind: "passenger", id: draft.saved!.id, version: draft.saved!.version, label: draft.saved!.name }) : undefined} />
            ))}
          </div>
          {errors.passengers && <p id="passengers-error" className="text-sm text-rose-700">{errors.passengers}</p>}
          <button type="button" {...errorProps("passengers", errors.passengers)} className={`${buttonSecondary} justify-self-start`}
            onClick={() => { clearError("passengers"); setDrafts((previous) => [...previous, draftOf(null)]); }}>
            <Plus className="size-4" aria-hidden="true" />Agregar pasajero
          </button>
        </>}
      </form>
      {cancelTarget && <CancelDialog target={cancelTarget} onClose={() => setCancel(null)} onDone={onClose} />}
    </AdminDialog>
  );
}
