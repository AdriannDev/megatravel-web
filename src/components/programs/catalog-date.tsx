"use client";

import React, { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { formatMonthYear } from "../../lib/content/format";
import { catalogRangeErrors, type CatalogRangeErrors } from "../../lib/content/public-catalog-params";
import { todayIn } from "../../lib/content/time";
import { CatalogIcon } from "./catalog-icons";

const fullDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeZone: "UTC" });
const focus = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-home-navy";
const button = `grid size-11 place-items-center rounded-home-md text-home-navy hover:bg-home-chip-bg ${focus}`;
const iso = (date: Date) => date.toISOString().slice(0, 10);

function Calendar({ label, selected, close }: { label: string; selected: string; close: (date?: string) => void }) {
  const [today] = useState(() => todayIn("America/Lima"));
  const [active, setActive] = useState(() => selected && !catalogRangeErrors({ desde: selected }) ? selected : today);
  const first = active.slice(0, 8) + "01";
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const days = end.getUTCDate();
  const navigation = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = navigation.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
  }, [active]);

  function dismiss(date?: string) {
    navigation.current?.close();
    close(date);
  }

  function move(months: number, delta = 0) {
    const date = new Date(active);
    if (months) {
      const day = date.getUTCDate();
      date.setUTCMonth(date.getUTCMonth() + months + 1, 0);
      date.setUTCDate(Math.min(day, date.getUTCDate()));
    } else {
      date.setUTCDate(date.getUTCDate() + delta);
    }
    if (date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999) setActive(iso(date));
  }

  function onKey(event: KeyboardEvent) {
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key === "PageUp" || event.key === "PageDown") move(event.key === "PageUp" ? -1 : 1);
    else if (Object.hasOwn(deltas, event.key)) move(0, deltas[event.key]);
    else return;
    event.preventDefault();
  }

  return (
    <dialog ref={navigation} aria-label={`Fecha de salida · ${label}`} onCancel={(event) => { event.preventDefault(); dismiss(); }}
      className="fixed inset-0 m-auto max-h-[95dvh] w-[342px] max-w-[calc(100vw-16px)] overflow-auto rounded-home-lg bg-home-surface p-4 text-sm text-home-ink shadow-home-modal backdrop:bg-home-backdrop/60">
      <div className="flex items-center justify-between">
        <button type="button" className={button} aria-label="Mes anterior" disabled={first === "0001-01-01"} onClick={() => move(-1)}>
          <CatalogIcon name="chevronLeft" />
        </button>
        <strong aria-live="polite" aria-atomic="true">{formatMonthYear(first)}</strong>
        <button type="button" className={button} aria-label="Mes siguiente" disabled={first === "9999-12-01"} onClick={() => move(1)}>
          <CatalogIcon name="chevronRight" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center" onKeyDown={onKey}>
        {["L", "M", "X", "J", "V", "S", "D"].map((day) =>
          <span key={day} aria-hidden="true" className="py-2 text-xs font-bold text-home-muted">{day}</span>)}
        {Array.from({ length: days }, (_, index) => {
          const date = first.slice(0, 8) + String(index + 1).padStart(2, "0");
          return <button key={date} type="button" style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
            aria-label={fullDate.format(new Date(date))} aria-pressed={date === selected} aria-current={date === today ? "date" : undefined}
            tabIndex={date === active ? 0 : -1}
            className={`min-h-11 rounded-home-md tabular-nums hover:bg-home-chip-bg aria-[current=date]:font-bold aria-[pressed=true]:bg-home-blue aria-[pressed=true]:text-white ${focus}`}
            onClick={() => dismiss(date)}>{index + 1}</button>;
        })}
      </div>
      <button className={`${button} ml-auto w-auto px-3 font-semibold`} type="button" onClick={() => dismiss()}>Cerrar</button>
    </dialog>
  );
}

export function CatalogDate({ name, value, error, hydrated }: {
  name: "desde" | "hasta"; value?: string; error?: CatalogRangeErrors["hasta"]; hydrated: boolean;
}) {
  const label = name === "desde" ? "Desde" : "Hasta";
  const input = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<string>();
  return <div className="min-w-0">
    <label htmlFor={name} className="font-semibold">{label}</label>
    <div className="mt-1 flex items-center rounded-home-md border border-home-tab-border bg-home-surface focus-within:border-home-blue">
      <input ref={input} key={value} id={name} name={name} type="text" placeholder="AAAA-MM-DD" defaultValue={value}
        autoComplete="off" aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-error` : undefined}
        className={`min-h-11 min-w-0 flex-1 rounded-home-md px-2 text-sm tabular-nums placeholder:text-home-muted ${focus}`} />
      {hydrated && <button type="button" className={button} aria-label={`Abrir calendario de ${label}`} aria-haspopup="dialog"
        onClick={() => setSelected(input.current?.value)}><CatalogIcon name="calendar" size={17} /></button>}
    </div>
    {error && <p role="alert" id={`${name}-error`} className="mt-1 text-rose-800">
      {error === "reversed_range" ? "La fecha final debe ser igual o posterior a la inicial." : "Escribe una fecha válida en formato AAAA-MM-DD."}
    </p>}
    {selected !== undefined && <Calendar label={label} selected={selected} close={(date) => {
      if (date && input.current) input.current.value = date;
      setSelected(undefined);
      input.current?.focus();
    }} />}
  </div>;
}
