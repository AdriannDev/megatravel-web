"use client";

import { useEffect, useRef, useState } from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatMonthYear, formatShortDate, formatUsd, safeHttpsUrl, whatsappQuoteUrl } from "../../lib/content/format";
import { formatMtpe } from "../../lib/content/mtpe";

type Departure = ProgramJson["departures"][number];
type Props = Pick<ProgramJson, "code" | "title" | "meganetUrl"> & {
  departures: readonly Departure[];
  whatsapp?: string | null;
};

const weekdays = [
  ["L", "Lunes"], ["M", "Martes"], ["X", "Miércoles"], ["J", "Jueves"],
  ["V", "Viernes"], ["S", "Sábado"], ["D", "Domingo"],
];
const fullDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeZone: "UTC" });
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";
const link = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-4 text-sm font-semibold ${focus}`;
const monthControl = `min-h-11 min-w-11 rounded-lg border border-web-border text-xl text-web-brand hover:bg-web-brand/10 print:hidden ${focus}`;
const countLabel = (count: number) => count === 1 ? "1 salida" : `${count} salidas`;
const editorialColor = /^#[0-9a-f]{6}$/i;

function DepartureRow({ departure, reserveUrl, quoteUrl }: {
  departure: Departure;
  reserveUrl: string | null;
  quoteUrl: string | null;
}) {
  const { date, returnDate, priceDouble, pricePrevious, quota, lastSeats, promotion } = departure;
  return (
    <li className="flex break-inside-avoid flex-wrap items-center justify-between gap-4 rounded-lg border border-web-border p-4">
      <div className="min-w-0">
        <time dateTime={date} className="font-semibold">{formatShortDate(date)}</time>
        <p className="text-sm text-web-muted">Regreso: <time dateTime={returnDate}>{formatShortDate(returnDate)}</time></p>
        {quota !== null && quota > 0 && <p className="mt-2 text-sm text-web-muted">Disponibilidad: {quota}</p>}
        {(lastSeats || promotion) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            {lastSeats && <span className="rounded-lg bg-web-warning/10 px-2 py-1 font-semibold text-web-warning">Últimas plazas</span>}
            {promotion && (
              <span className="rounded-lg border border-web-border px-2 py-1 wrap-anywhere"
                style={{ borderColor: editorialColor.test(promotion.color) ? promotion.color : undefined }}>
                {promotion.label}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {pricePrevious !== null && pricePrevious > priceDouble && (
          <span className="text-sm text-web-muted">
            <span className="sr-only">Precio anterior </span><s>{formatUsd(pricePrevious)}</s>
          </span>
        )}
        <span className="text-xl font-semibold">
          <span className="sr-only">Precio vigente </span>{formatUsd(priceDouble)}
        </span>
      </div>
      {(reserveUrl || quoteUrl) && (
        <div className="flex flex-wrap gap-2 print:hidden">
          {reserveUrl && (
            <a className={`${link} bg-web-reserve text-web-on-reserve hover:underline`} href={reserveUrl} target="_blank" rel="noopener noreferrer">
              Reservar<span className="sr-only"> (Se abre en una pestaña nueva)</span>
            </a>
          )}
          {quoteUrl && (
            <a className={`${link} border border-web-brand text-web-brand hover:bg-web-brand/10`} href={quoteUrl}>
              Cotizar ahora
            </a>
          )}
        </div>
      )}
    </li>
  );
}

export function DeparturesCalendar({ code, title, departures, meganetUrl, whatsapp }: Props) {
  const [displayedMonth, setDisplayedMonth] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const dateToFocus = useRef<string | null>(null);
  const visible = departures.filter(({ quota }) => quota === null || quota > 0)
    .sort((left, right) => left.date.localeCompare(right.date));
  const month = displayedMonth ?? visible[0]?.date.slice(0, 7);
  const filteredDate = visible.some(({ date }) => date === selectedDate) ? selectedDate : null;

  useEffect(() => {
    const date = dateToFocus.current;
    if (date) {
      dateToFocus.current = null;
      calendar.current?.querySelector<HTMLButtonElement>(`button[data-date="${date}"]`)?.focus();
    }
  }, [month, filteredDate]);

  const heading = <h2 id="salidas-titulo" className="text-xl font-semibold">Elige tu fecha de salida</h2>;
  if (!month || !visible.length) {
    return (
      <section id="salidas" aria-labelledby="salidas-titulo" tabIndex={-1} className={`space-y-4 text-web-ink ${focus}`}>
        {heading}
        <p className="text-web-muted">No hay salidas disponibles</p>
      </section>
    );
  }

  const [year, monthNumber] = month.split("-").map(Number);
  const monthIndex = monthNumber - 1;
  const firstWeekday = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7;
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const monthLabel = formatMonthYear(`${month}-01`);
  const reserveUrl = safeHttpsUrl(meganetUrl);
  const results = filteredDate ? visible.filter(({ date }) => date === filteredDate) : visible;
  const byMonth = new Map<string, Departure[]>();
  for (const departure of results) {
    const key = departure.date.slice(0, 7);
    const group = byMonth.get(key);
    if (group) group.push(departure);
    else byMonth.set(key, [departure]);
  }

  function moveMonth(offset: number) {
    setDisplayedMonth(new Date(Date.UTC(year, monthIndex + offset, 1)).toISOString().slice(0, 7));
  }

  function clearFilter(date: string) {
    dateToFocus.current = date;
    setDisplayedMonth(date.slice(0, 7));
    setSelectedDate(null);
  }

  return (
    <section id="salidas" aria-labelledby="salidas-titulo" tabIndex={-1} className={`space-y-4 bg-web-surface text-web-ink ${focus}`}>
      <div className="space-y-2">
        {heading}
        <p className="text-sm text-web-muted">Por persona en habitación doble</p>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[22rem_minmax(0,1fr)] print:grid-cols-1">
        <div ref={calendar} className="w-full max-w-md space-y-4 rounded-lg border border-web-border py-4 sm:px-4">
          <div className="flex items-center justify-between gap-2 px-2 sm:px-0">
            <button type="button" aria-label="Mes anterior" className={monthControl}
              onClick={() => moveMonth(-1)}>‹</button>
            <p role="status" aria-atomic="true" className="text-center font-semibold">{monthLabel}</p>
            <button type="button" aria-label="Mes siguiente" className={monthControl}
              onClick={() => moveMonth(1)}>›</button>
          </div>
          <div className="grid grid-cols-7 text-center text-sm">
            {weekdays.map(([initial, label]) => (
              <span key={label} className="pb-2 font-semibold text-web-muted">
                <span className="sr-only">{label}</span><span aria-hidden="true">{initial}</span>
              </span>
            ))}
            {Array.from({ length: firstWeekday }, (_, gap) => <span key={gap} aria-hidden="true" />)}
            {Array.from({ length: lastDay }, (_, index) => {
              const day = index + 1;
              const date = `${month}-${String(day).padStart(2, "0")}`;
              const matches = visible.filter((departure) => departure.date === date);
              if (!matches.length) return <span key={date} className="grid min-h-11 place-items-center text-web-muted">{day}</span>;

              const lastSeats = matches.some((departure) => departure.lastSeats);
              const quotas = new Set(matches.flatMap(({ quota }) => quota === null ? [] : [`Disponibilidad: ${quota}`]));
              const label = [
                fullDate.format(new Date(Date.UTC(year, monthIndex, day))),
                ...(quotas.size ? quotas : ["Disponible"]), ...(lastSeats ? ["Últimas plazas"] : []),
              ].join(", ");
              const selected = filteredDate === date;
              return (
                <button key={date} type="button" data-date={date} aria-label={label} aria-pressed={selected}
                  onClick={() => setSelectedDate(date)} className={`grid min-h-11 min-w-11 place-items-center rounded-lg focus-visible:z-10 ${focus}`}>
                  <span aria-hidden="true" className={`flex size-9 items-center justify-center gap-0.5 rounded-full font-semibold
                    ${lastSeats ? "bg-web-warning/10 text-web-warning" : "bg-web-brand/10 text-web-brand"}
                    ${selected ? "ring-2 ring-web-focus ring-inset" : ""}`}>
                    {day}{lastSeats && <span className="text-xs">!</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-2 border-t border-web-border px-2 pt-4 text-sm text-web-muted sm:px-0">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3 rounded-full bg-web-brand" />Disponible
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="font-bold text-web-warning">!</span>Últimas plazas
            </li>
          </ul>
        </div>
        <div className="min-w-0 space-y-4">
          <p role="status" aria-atomic="true" className="sr-only">{countLabel(results.length)}</p>
          {filteredDate && (
            <button type="button" className={`${link} border border-web-brand text-web-brand hover:bg-web-brand/10 print:hidden`}
              onClick={() => clearFilter(filteredDate)}>Ver todas las salidas</button>
          )}
          {Array.from(byMonth, ([key, group]) => (
            <div key={key} className="space-y-2">
              <h3 className="font-semibold">
                {formatMonthYear(`${key}-01`)}
                <span className="ml-2 text-sm font-normal text-web-muted">· {countLabel(group.length)}</span>
              </h3>
              <ul className="space-y-2">
                {group.map((departure, index) => (
                  <DepartureRow key={`${departure.date}-${index}`} departure={departure} reserveUrl={reserveUrl}
                    quoteUrl={whatsappQuoteUrl(whatsapp, `Hola, quiero cotizar ${title} (${formatMtpe(code)}) con salida el ${formatShortDate(departure.date)}.`)} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
