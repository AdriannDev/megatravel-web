"use client";

/**
 * DeparturesCalendar — «Salidas» section: calendar and departure list (R6, R7, R23, brechas D11, D11a, D11b).
 * DepartureDateSummary — «N fechas de salida» accordion of the header (brechas D9).
 *
 * DeparturesCalendar props (renders the whole `<section id="salidas">`, placed by Task 3 after ProgramNav):
 * - `code` (number), `title` (string): used in the WhatsApp quote message of each row.
 * - `departures` (ProgramJson["departures"]): published departures; rows with `quota === 0` are left out.
 * - `bookingUrl` (string | null): «Reservar» of each row, hidden without a safe HTTPS URL.
 * - `whatsapp?` (string | null): «Cotizar ahora» of each row (with its date), hidden without a number.
 *
 * DepartureDateSummary props (Task 3 places it in the summary column of the header, under the flight panel):
 * - `departures` (ProgramJson["departures"]).
 *
 * The calendar moves only between months with departures. The list starts with the complete chosen month.
 * Side by side, whole rows from later months, then the closest earlier dates, fill the remaining height.
 * «Ver las N salidas» expands the list in date order. A row shows «N cupos disponibles» only for non-null quotas and a
 * «Disponible» or «Últimos cupos» badge, never «Agotado». A calendar day selects its departure; a summary chip
 * (a `#salida-…` link) also changes the calendar month and focuses the row. Without JavaScript the list
 * shows every month, so all departures stay reachable.
 */
import { AlertTriangle, ArrowRight, CalendarDays, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ProgramJson } from "../../lib/content/export";
import { formatDepartureDate, formatMonthYear, formatUsd, safeHttpsUrl } from "../../lib/content/format";
import { PromotionLabel } from "../promo/promotion-label";
import { buttonOrange, buttonOutline, compactQuery, container, eyebrow, focusRing, iconButton, programQuoteUrl, scrollBehavior } from "./detail";
import { useMediaQuery } from "./detail/use-media-query";

type Departure = ProgramJson["departures"][number];
type DeparturesCalendarProps = Pick<ProgramJson, "code" | "title" | "bookingUrl"> & {
  departures: readonly Departure[];
  whatsapp?: string | null;
};
type Row = Departure & { id: string; month: string };

const SELECT_EVENT = "megatravel:departure";
const fullDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeZone: "UTC" });
const weekdays = ["L", "M", "X", "J", "V", "S", "D"];
const monthNames = Array.from({ length: 12 }, (_, index) => formatMonthYear(`2000-${String(index + 1).padStart(2, "0")}-01`).split(" ")[0]);
const monthName = (month: string) => monthNames[Number(month.slice(5, 7)) - 1];
const dateLabel = (date: string) => fullDate.format(new Date(`${date}T00:00:00Z`));
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Visible departures in date order, each with a unique row id (`salida-YYYY-MM-DD`, then `-2`, `-3`… on shared dates). */
function toRows(departures: readonly Departure[]): Row[] {
  const seen = new Map<string, number>();
  return departures.filter(({ quota }) => quota === null || quota > 0)
    .toSorted((left, right) => left.date.localeCompare(right.date))
    .map((departure) => {
      const count = (seen.get(departure.date) ?? 0) + 1;
      seen.set(departure.date, count);
      return { ...departure, id: `salida-${departure.date}${count > 1 ? `-${count}` : ""}`, month: departure.date.slice(0, 7) };
    });
}

const groupByMonth = (rows: Row[]) => Map.groupBy(rows, ({ month }) => month);
const yearsOf = (rows: Row[]) => [...new Set(rows.map(({ date }) => date.slice(0, 4)))].join(" / ");

function Calendar({ rows, months, month, selected, onMonth, onSelect }: {
  rows: Row[];
  months: string[];
  month: string;
  selected: Row | undefined;
  onMonth: (month: string) => void;
  onSelect: (row: Row) => void;
}) {
  const index = months.indexOf(month);
  const previous = months[index - 1];
  const next = months[index + 1];
  const year = month.slice(0, 4);
  const [yearNumber, monthNumber] = month.split("-").map(Number);
  const blanks = (new Date(Date.UTC(yearNumber, monthNumber - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(yearNumber, monthNumber, 0)).getUTCDate();
  const otherYears = months.filter((value) => !value.startsWith(year));

  return (
    <div className="rounded-[11px] border border-home-border bg-home-surface px-6 pb-5 pt-[23px] max-[1180px]:px-4 max-[370px]:px-[11px]">
      <div className="flex items-center justify-between gap-[7px]">
        <button type="button" aria-label="Mes anterior con salidas" disabled={previous === undefined} className={`${iconButton} print:hidden`}
          onClick={previous === undefined ? undefined : () => onMonth(previous)}>
          <ChevronLeft aria-hidden="true" size={20} />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-[15px] font-bold text-home-ink">
          <label className="relative inline-flex w-[132px] min-w-0 items-center">
            <span className="sr-only">Mes de salida</span>
            <select value={month} onChange={(event) => {
              const value = event.currentTarget.value;
              if (months.includes(value)) onMonth(value);
            }} className={`min-h-11 w-full cursor-pointer appearance-none truncate rounded-home-sm border border-home-outline-border bg-home-surface pl-2.5 pr-7 font-bold text-inherit ${focusRing}`}>
              {monthNames.map((name, position) => {
                const value = `${year}-${String(position + 1).padStart(2, "0")}`;
                const available = months.includes(value);
                return (
                  <option key={value} value={value} disabled={!available} aria-label={available ? undefined : `${name}, sin salidas`}>
                    {available ? name : `${name} —`}
                  </option>
                );
              })}
              {otherYears.length > 0 && (
                <optgroup label="Otros años">
                  {otherYears.map((value) => <option key={value} value={value}>{monthName(value)} {value.slice(0, 4)}</option>)}
                </optgroup>
              )}
            </select>
            <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute right-2 text-home-navy" />
          </label>
          <span className="inline-flex min-h-11 items-center rounded-home-sm border border-home-outline-border px-2.5 tabular-nums">{year}</span>
        </div>
        <button type="button" aria-label="Mes siguiente con salidas" disabled={next === undefined} className={`${iconButton} print:hidden`}
          onClick={next === undefined ? undefined : () => onMonth(next)}>
          <ChevronRight aria-hidden="true" size={20} />
        </button>
      </div>
      <div aria-hidden="true" className="mt-[5px] grid h-10 grid-cols-7 items-center text-center text-xs font-bold text-home-catalog-muted">
        {weekdays.map((day, position) => <span key={position}>{day}</span>)}
      </div>
      <div role="group" aria-label={`${monthName(month)} ${year}`} className="grid auto-rows-[48px] grid-cols-7 place-items-center text-sm">
        {Array.from({ length: blanks }, (_, position) => <span key={`blank-${position}`} aria-hidden="true" />)}
        {Array.from({ length: days }, (_, position) => {
          const day = position + 1;
          const date = `${month}-${String(day).padStart(2, "0")}`;
          const matches = rows.filter((row) => row.date === date);
          if (!matches.length) return <span key={date} className="grid aspect-square w-[min(100%,44px)] place-items-center text-mt-secondary">{day}</span>;
          const few = matches.some(({ lastSeats }) => lastSeats);
          const pressed = selected?.date === date;
          return (
            <button key={date} type="button" aria-label={`${dateLabel(date)}, ${few ? "Últimos cupos" : "Disponible"}`} aria-pressed={pressed}
              onClick={() => onSelect(matches[0])}
              className={`grid aspect-square w-[min(100%,44px)] place-items-center rounded-full border p-0 font-bold tabular-nums transition-transform hover:scale-105 motion-reduce:transition-none
                ${few ? "border-detail-last-seats-border bg-detail-last-seats-bg text-detail-last-seats-ink" : "border-home-blue bg-home-blue text-white"}
                ${pressed ? "outline-2 outline-offset-2 outline-home-navy" : ""} ${focusRing}`}>
              {day}
            </button>
          );
        })}
      </div>
      <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-2.5 border-t border-home-border pt-3.5 text-[11px] leading-4 text-mt-secondary">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><i aria-hidden="true" className="size-3 rounded-full bg-home-blue" />Disponible</span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <i aria-hidden="true" className="size-3 rounded-full border border-detail-last-seats-border bg-detail-last-seats-bg" />Últimos cupos
        </span>
      </div>
    </div>
  );
}

function DepartureRow({ row, selected, reserveUrl, quoteUrl }: { row: Row; selected: boolean; reserveUrl: string | null; quoteUrl: string | null }) {
  const { id, date, returnDate, priceDouble, pricePrevious, quota, lastSeats, promotion } = row;
  const badge = "inline-flex min-h-[26px] max-w-full items-center gap-[5px] rounded-home-sm border px-[7px] py-[3px] text-[11px] font-bold leading-[15px] wrap-anywhere";
  return (
    <article id={id} tabIndex={-1} aria-label={formatDepartureDate(date)} data-selected={selected || undefined}
      className={`grid min-h-[75px] scroll-mt-4 grid-cols-[minmax(126px,1.1fr)_minmax(132px,.6fr)_minmax(110px,1.3fr)_auto] items-center gap-2.5 px-5 py-3 outline-none break-inside-avoid
        [&+&]:border-t [&+&]:border-home-border focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-home-navy
        max-[1180px]:grid-cols-[minmax(115px,1fr)_minmax(var(--price-min,132px),.7fr)_minmax(0,1fr)] max-[1180px]:gap-x-2.5 max-[1180px]:gap-y-2 max-[761px]:[--price-min:90px]
        max-[760px]:grid-cols-[minmax(0,1fr)_min(44%,128px)] max-[760px]:items-start max-[760px]:gap-[9px] max-[760px]:rounded-home-lg max-[760px]:border max-[760px]:border-home-border max-[760px]:bg-home-surface max-[760px]:px-4 max-[760px]:py-3.5
        ${selected ? "bg-detail-selected-row shadow-[inset_3px_0_var(--color-home-blue)] max-[760px]:border-home-blue max-[760px]:shadow-none" : ""}`}>
      <div className="min-w-0 wrap-anywhere">
        <strong className="text-[15px] leading-[18px] text-home-ink">{formatDepartureDate(date)}</strong>
        <p className="mt-[3px] text-[11px] leading-4 text-home-catalog-muted">Regreso: {formatDepartureDate(returnDate)}</p>
        {quota !== null && (
          <p className="mt-[5px] w-fit max-w-full rounded-detail-sm bg-home-blue-soft px-1.5 py-0.5 text-xs font-bold text-home-blue">
            {plural(quota, "cupo disponible", "cupos disponibles")}
          </p>
        )}
      </div>
      <p className="grid min-w-0 wrap-anywhere max-[760px]:justify-items-end max-[760px]:text-right">
        <span className="text-[11px] leading-4 text-home-catalog-muted">Desde</span>
        <strong className="text-lg leading-[21px] tracking-[-.45px] text-home-blue tabular-nums">{formatUsd(priceDouble)}</strong>
        {pricePrevious !== null && pricePrevious > priceDouble && (
          <del className="text-xs text-home-catalog-muted tabular-nums"><span className="sr-only">Precio anterior </span>{formatUsd(pricePrevious)}</del>
        )}
      </p>
      <div className="flex min-w-0 flex-wrap items-center gap-[5px] max-[760px]:col-span-2">
        {lastSeats
          ? <span className={`${badge} border-detail-last-seats-border bg-detail-last-seats-bg text-detail-last-seats-ink`}><AlertTriangle aria-hidden="true" size={13} />Últimos cupos</span>
          : <span className={`${badge} border-detail-available-border bg-detail-available-bg text-detail-available-ink`}><CheckCircle2 aria-hidden="true" size={13} />Disponible</span>}
        {promotion && (
          <>
            <span className="sr-only">Promoción </span>
            <PromotionLabel design={promotion.design}>{promotion.label}</PromotionLabel>
          </>
        )}
      </div>
      {(reserveUrl || quoteUrl) && (
        <div className="col-start-4 grid grid-cols-[92px_119px] justify-end gap-2 print:hidden max-[1180px]:col-span-full max-[1180px]:col-start-1 max-[760px]:grid-cols-2">
          {reserveUrl && <a href={reserveUrl} className={`${buttonOrange} min-h-11 whitespace-nowrap px-[13px] py-2 text-[13px]`}>Reservar</a>}
          {quoteUrl && (
            <a href={quoteUrl} target="_blank" rel="noopener noreferrer" className={`${buttonOutline} col-start-2 min-h-11 whitespace-nowrap px-[13px] py-2 text-[13px] max-[760px]:whitespace-normal`}>
              Cotizar ahora<span className="sr-only"> por WhatsApp (se abre en una pestaña nueva)</span>
            </a>
          )}
        </div>
      )}
    </article>
  );
}

/** Measure the real list before paint, including heading gaps, card borders and the toggle if needed. */
function measureRows(calendar: HTMLElement, column: HTMLElement, forwardMonths: number, total: number) {
  const list = column.firstElementChild!;
  // Include every month in the measurement before paint. The render then keeps only those that fit.
  list.removeAttribute("data-unmeasured");
  const bottom = calendar.getBoundingClientRect().bottom;
  const listBottom = list.getBoundingClientRect().bottom;
  if (listBottom <= bottom) return total;
  const cutoff = bottom - (column.getBoundingClientRect().bottom - listBottom);
  let count = 0;
  for (const [index, group] of Array.from(list.children).entries()) {
    const articles = Array.from(group.querySelectorAll("article"));
    let edge = group.getBoundingClientRect().bottom;
    count += articles.length;
    if (edge <= cutoff) continue;
    if (index === 0) return count;
    // Trim the farthest dates first. Earlier months keep their last rows.
    for (const article of index < forwardMonths ? articles.reverse() : articles) {
      edge -= article.getBoundingClientRect().height;
      count--;
      if (edge <= cutoff) break;
    }
    return count;
  }
  return count;
}

export function DeparturesCalendar({ code, title, departures, bookingUrl, whatsapp }: DeparturesCalendarProps) {
  const rows = toRows(departures);
  const groups = groupByMonth(rows);
  const months = [...groups.keys()];
  const [view, setView] = useState<{ month?: string; selectedId?: string; showAll: boolean; limit?: number }>({ showAll: false });
  const calendar = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const focusRow = useRef<string | null>(null);
  const month = view.month && months.includes(view.month) ? view.month : months[0];
  const selected = rows.find(({ id }) => id === view.selectedId);
  const ids = rows.map(({ id }) => id).join(" ");
  const chosen = groups.get(month) ?? [];
  const forwardMonths = months.length - months.indexOf(month);

  useLayoutEffect(() => {
    if (view.showAll || months.length < 2 || !calendar.current || !column.current) return;
    if (view.limit === undefined) {
      const limit = matchMedia(compactQuery).matches ? chosen.length
        : measureRows(calendar.current, column.current, forwardMonths, rows.length);
      setView({ ...view, limit });
    } else if (view.limit > chosen.length && view.limit < rows.length &&
      column.current.getBoundingClientRect().bottom > calendar.current.getBoundingClientRect().bottom) {
      // A partial heading can wrap after its count changes from «7» to «2 de 7».
      setView({ ...view, limit: view.limit - 1 });
    }
  }, [view, months.length, chosen.length, forwardMonths, rows.length]);

  useEffect(() => {
    function reset() {
      setView((current) => current.limit === undefined ? current : { ...current, limit: undefined });
    }
    window.addEventListener("resize", reset);
    document.fonts?.addEventListener("loadingdone", reset);
    return () => {
      window.removeEventListener("resize", reset);
      document.fonts?.removeEventListener("loadingdone", reset);
    };
  }, []);

  useEffect(() => {
    function follow(event: Event) {
      const row = ids.split(" ").find((id) => id === `salida-${(event as CustomEvent<string>).detail}`);
      if (!row) return;
      focusRow.current = row;
      setView({ month: row.slice(7, 14), selectedId: row, showAll: false });
    }
    window.addEventListener(SELECT_EVENT, follow);
    return () => window.removeEventListener(SELECT_EVENT, follow);
  }, [ids]);

  useEffect(() => {
    const id = focusRow.current;
    if (!id) return;
    focusRow.current = null;
    const target = document.getElementById(id);
    target?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    target?.focus({ preventScroll: true });
  }, [view]);

  const heading = (description?: string) => (
    <header className="mb-6 max-[760px]:mb-5">
      {rows.length > 0 && (
        <p className={`${eyebrow} flex items-center gap-2.5 before:h-0.5 before:w-[18px] before:flex-none before:bg-home-accent`}>
          Salidas {yearsOf(rows)} · {plural(rows.length, "fecha", "fechas")}
        </p>
      )}
      <h2 id="salidas-titulo" className="mt-2 text-[clamp(28px,2.5vw,36px)] font-normal leading-[1.15] tracking-[-1.1px] text-home-ink text-balance">Elige tu fecha de salida</h2>
      {description && <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-mt-secondary">{description}</p>}
    </header>
  );
  // Leave half a pixel for scroll rounding at the sticky navigation's boundary.
  const section = `max-[761px]:scroll-mt-4 bg-home-bg py-12 font-home text-home-ink-body outline-none max-[760px]:py-8
    min-[761px]:[@media_screen_and_(height>480px)]:[scroll-margin-top:calc(min(0px,var(--program-nav-height)_-_var(--site-header-offset))_+_0.5px)]! ${focusRing}`;

  if (!month) {
    return (
      <section id="salidas" aria-labelledby="salidas-titulo" tabIndex={-1} className={section}>
        <div className={container}>
          {heading()}
          <p className="rounded-home-md bg-home-outline-hover px-4 py-3 text-sm text-home-navy">No hay salidas disponibles</p>
        </div>
      </section>
    );
  }

  const { showAll, limit } = view;
  const unmeasured = !showAll && limit === undefined && months.length > 1;
  const start = rows.indexOf(chosen[0]);
  const shown = showAll ? rows : [...rows.slice(start), ...rows.slice(0, start).reverse()].slice(0, limit);
  const reserveUrl = safeHttpsUrl(bookingUrl);
  const description = (selected ?? chosen[0]).priceCondition || "Precios por persona en habitación doble.";
  return (
    <section id="salidas" aria-labelledby="salidas-titulo" tabIndex={-1} className={section}>
      <div className={container}>
        {heading(description)}
        <div className="grid grid-cols-[minmax(265px,400fr)_minmax(0,888fr)] items-start gap-8 max-[960px]:gap-5 max-[760px]:grid-cols-1 max-[760px]:gap-6 print:block">
          <div ref={calendar} className="print:hidden">
            <Calendar rows={rows} months={months} month={month} selected={selected}
              onMonth={(value) => setView({ month: value, showAll: false })}
              onSelect={(row) => setView({ month: row.month, selectedId: row.id, showAll: false })} />
          </div>
          <div ref={column} className="grid min-w-0 gap-6">
            <div id="lista-salidas" data-unmeasured={unmeasured ? "" : undefined}
              className="grid min-w-0 gap-6 [@media(scripting:enabled)]:[&[data-unmeasured]>div+div]:hidden print:[&>div+div]:block!">
              {Array.from(groupByMonth(shown), ([key, group]) => {
                const total = groups.get(key)!.length;
                const count = group.length < total ? `${group.length} de ${total} salidas` : plural(total, "salida", "salidas");
                const ordered = !showAll && key < month ? group.reverse() : group;
                return (
                  <div key={key}>
                    <h3 className="mb-[9px] text-[17px] font-bold leading-[21px] text-home-ink">
                      {formatMonthYear(`${key}-01`)} <span className="font-medium text-mt-secondary">· {count}</span>
                    </h3>
                    <div className="overflow-clip rounded-home-card border border-home-border border-t-home-ink-body bg-home-surface max-[760px]:grid max-[760px]:gap-2 max-[760px]:overflow-visible max-[760px]:border-0 max-[760px]:bg-transparent">
                      {ordered.map((row) => (
                        <DepartureRow key={row.id} row={row} selected={row.id === selected?.id} reserveUrl={reserveUrl}
                          quoteUrl={programQuoteUrl(whatsapp, title, code, row.date)} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {months.length > 1 && limit !== rows.length && (
              <button type="button" aria-controls="lista-salidas" aria-expanded={showAll}
                onClick={() => setView({ month, selectedId: selected?.id, showAll: !showAll })}
                className={`inline-flex min-h-11 items-center gap-2 justify-self-start text-sm font-semibold text-home-blue underline-offset-4 hover:underline print:hidden ${focusRing} ${unmeasured ? "[@media(scripting:enabled)]:invisible" : ""}`}>
                {showAll ? "Ver menos salidas" : `Ver las ${rows.length} salidas de ${yearsOf(rows)}`}
                <ArrowRight aria-hidden="true" size={16} className={showAll ? "-rotate-90" : "rotate-90"} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function DepartureDateSummary({ departures }: { departures: readonly Departure[] }) {
  const rows = toRows(departures);
  const compact = useMediaQuery(compactQuery);
  const [opened, setOpened] = useState<boolean>();
  const expanded = opened ?? !compact;
  if (!rows.length) return null;
  const firstYear = rows[0].date.slice(0, 4);
  return (
    <div className="@container overflow-hidden rounded-home-lg border border-home-navy print:hidden">
      <button type="button" aria-controls="resumen-salidas" aria-expanded={expanded} onClick={() => setOpened(!expanded)}
        className="flex min-h-[62px] w-full items-center gap-3 bg-home-outline-hover px-5 text-left text-[17px] font-bold text-home-navy focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-home-navy @max-[260px]:gap-2 @max-[260px]:px-3">
        <CalendarDays aria-hidden="true" size={21} className="shrink-0" />{plural(rows.length, "fecha de salida", "fechas de salida")}
        <ChevronDown aria-hidden="true" size={21} className={`ml-auto shrink-0 transition-transform motion-reduce:transition-none ${expanded ? "" : "-rotate-90"}`} />
      </button>
      {expanded && (
        <div id="resumen-salidas" className={`px-5 pb-4 pt-[15px] @max-[260px]:px-3 ${opened === undefined ? "max-[760px]:[@media(scripting:enabled)]:hidden" : ""}`}>
          <p className={`${eyebrow} pb-2 text-xs!`}>Salidas {firstYear}</p>
          {Array.from(groupByMonth(rows), ([month, group]) => (
            <div key={month} className="grid grid-cols-[144px_minmax(0,1fr)] items-center border-t border-home-border py-1.5 @max-[252px]:grid-cols-1 @max-[252px]:gap-1.5">
              <strong className="text-[15px] font-semibold text-home-ink">{monthName(month)}{month.startsWith(firstYear) ? "" : ` ${month.slice(0, 4)}`}</strong>
              <div className="flex flex-wrap gap-x-3 gap-y-4 py-1">
                {group.map((row) => (
                  <a key={row.id} href={`#${row.id}`} aria-label={row.lastSeats ? `${dateLabel(row.date)}, Últimos cupos` : dateLabel(row.date)}
                    onClick={(event) => {
                      event.preventDefault();
                      window.dispatchEvent(new CustomEvent(SELECT_EVENT, { detail: row.date }));
                    }}
                    className={`relative inline-grid min-h-[30px] min-w-[37px] place-items-center rounded-home-sm border px-1.5 py-1 text-[14.5px] font-semibold leading-5 tabular-nums
                      before:absolute before:-inset-x-1.5 before:-inset-y-2 before:content-[''] hover:border-home-navy ${focusRing}
                      ${row.lastSeats ? "border-detail-last-seats-border bg-detail-last-seats-bg text-detail-last-seats-ink" : "border-home-outline-border bg-home-surface text-home-ink-body"}`}>
                    {Number(row.date.slice(8))}
                  </a>
                ))}
              </div>
            </div>
          ))}
          <a href="#salidas" className={`mt-3 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-home-blue underline-offset-4 hover:underline ${focusRing}`}>
            Ver salidas con precios<ArrowRight aria-hidden="true" size={18} className="shrink-0" />
          </a>
        </div>
      )}
    </div>
  );
}
