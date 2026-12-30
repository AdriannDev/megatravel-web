"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { formatUsd } from "../../lib/content/format";
import type { CatalogFacetOptions, CatalogQuery } from "../../lib/content/public-catalog-params";

type Bounds = Pick<CatalogQuery, "precioMin" | "precioMax">;
type Limits = NonNullable<CatalogFacetOptions["price"]>;

export function priceBounds({ precioMin, precioMax }: Bounds, limits: CatalogFacetOptions["price"]) {
  return {
    precioMin: precioMin === limits?.min ? undefined : precioMin,
    precioMax: precioMax === limits?.max ? undefined : precioMax,
  };
}

export function priceChip({ precioMin, precioMax }: Bounds) {
  if (precioMin === undefined) return precioMax === undefined ? "" : `Precio: hasta ${formatUsd(precioMax)}`;
  if (precioMax === undefined) return `Precio: desde ${formatUsd(precioMin)}`;
  return `Precio: ${formatUsd(precioMin)} – ${formatUsd(precioMax).replace(/^USD /, "")}`;
}

export function useCatalogPrice(query: CatalogQuery, href: string, limits: CatalogFacetOptions["price"]) {
  const [draft, setDraft] = useState<{ href: string; bounds: Bounds } | null>(null);
  if (draft && draft.href !== href) setDraft(null);
  const bounds = priceBounds(draft?.href === href ? draft.bounds : query, limits);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; form: HTMLFormElement } | null>(null);

  function cancel() {
    if (!pending.current) return false;
    clearTimeout(pending.current.timer);
    pending.current = null;
    return true;
  }

  useLayoutEffect(() => () => { cancel(); }, [href]);

  function flush() {
    const form = pending.current?.form;
    cancel();
    form?.requestSubmit();
  }

  function edit(next: Bounds, form: HTMLFormElement | null) {
    cancel();
    setDraft({ href, bounds: next });
    if (form) pending.current = { form, timer: setTimeout(flush, 400) };
  }

  return { bounds, cancel, flush, edit };
}

const range = "pointer-events-none absolute top-0 h-11 w-[calc(100%-44px)] touch-pan-y appearance-none bg-transparent outline-none "
  + "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-11 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-transparent "
  + "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-11 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent";

export function CatalogPrice({ limits: { min, max }, bounds, edit, cancel, hydrated }: {
  limits: Limits; bounds: Bounds; edit: (next: Bounds, form: HTMLFormElement | null) => void; cancel: () => boolean; hydrated: boolean;
}) {
  const dragging = useRef<{ bounds: Bounds; pending: boolean } | null>(null);
  const clamp = (value: number) => Math.max(min, Math.min(max, value));
  const low = clamp(bounds.precioMin ?? min);
  const high = clamp(bounds.precioMax ?? max);
  const position = (value: number) => (value - min) / (max - min);
  // Leave one full touch target between native thumb centres, even when the prices coincide.
  const left = `calc((100% - 88px) * ${position(low)} + 22px)`;
  const right = `calc((100% - 88px) * ${1 - position(high)} + 22px)`;

  function handle(lower: boolean) {
    const value = lower ? low : high;
    return <input type="range" name={lower ? "precio_min" : "precio_max"} min={min} max={max} step={100}
      aria-label={lower ? "Precio mínimo" : "Precio máximo"} aria-valuetext={formatUsd(value)}
      value={value} className={hydrated ? `${range} ${lower ? "peer/low left-0" : "peer/high right-0"}`
        : "block h-11 w-full min-w-0 accent-home-blue"}
      onPointerDown={(event) => {
        dragging.current = { bounds, pending: cancel() };
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus();
      }}
      onChange={({ currentTarget }) => {
        const amount = currentTarget.valueAsNumber;
        const next = lower ? Math.min(amount, high) : Math.max(amount, low);
        if (next === value) return;
        edit({ ...bounds, [lower ? "precioMin" : "precioMax"]: next }, dragging.current ? null : currentTarget.form);
      }}
      onPointerCancel={({ currentTarget }) => {
        const start = dragging.current;
        if (start) edit(start.bounds, start.pending ? currentTarget.form : null);
        dragging.current = null;
      }}
      onPointerUp={({ currentTarget }) => {
        const start = dragging.current;
        dragging.current = null;
        if (start && (start.pending || start.bounds.precioMin !== bounds.precioMin || start.bounds.precioMax !== bounds.precioMax)) {
          currentTarget.form?.requestSubmit();
        }
      }} />;
  }

  const dot = "pointer-events-none absolute top-1/2 size-[18px] -translate-y-1/2 rounded-full border-[3px] border-home-blue bg-home-surface outline-offset-2 outline-home-navy";
  return <fieldset data-tour="range" className="grid min-w-0 border-b border-home-border-subtle px-4 text-xs max-[760px]:text-[13px]">
    <legend className="mb-2 pt-3.5 font-bold">Precio por persona</legend>
    <dl className="grid grid-cols-2 gap-2 text-center">
      {([["Mínimo", low], ["Máximo", high]] as const).map(([label, value]) => (
        <div key={label} className="rounded-home-md border border-home-tab-border bg-home-bg py-1">
          <dt className="text-[11px] leading-[14px] text-home-muted">{label}</dt>
          <dd className="font-semibold text-home-ink tabular-nums">{formatUsd(value)}</dd>
        </div>
      ))}
    </dl>
    {hydrated ? <div className="relative -mx-3.5 h-11 touch-pan-y">
      <div className="absolute inset-x-[22px] top-5 h-1 rounded-full bg-home-border" />
      <div className="absolute top-5 h-1 bg-home-blue" style={{ left, right }} />
      {handle(true)}
      {handle(false)}
      <span className={`${dot} -translate-x-1/2 peer-focus-visible/low:outline-2`} style={{ left }} />
      <span className={`${dot} translate-x-1/2 peer-focus-visible/high:outline-2`} style={{ right }} />
    </div> : <div className="grid grid-cols-2 gap-2">{handle(true)}{handle(false)}</div>}
  </fieldset>;
}
