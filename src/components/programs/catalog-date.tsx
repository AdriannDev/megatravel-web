"use client";

import React, { useLayoutEffect, useRef, type ChangeEventHandler } from "react";
import type { CatalogRangeErrors } from "../../lib/content/public-catalog-params";

export function CatalogDate({ name, value, min, error, onChange }: {
  name: "desde" | "hasta"; value?: string; min?: string; error?: CatalogRangeErrors["hasta"]; onChange: ChangeEventHandler<HTMLInputElement>;
}) {
  const input = useRef<HTMLInputElement>(null);
  // Restore history changes without replacing the focused input or resetting the segment being edited.
  useLayoutEffect(() => {
    if (input.current && input.current.value !== (value ?? "")) input.current.value = value ?? "";
  }, [value]);

  return <div className="min-w-0">
    <label htmlFor={name} className="text-home-muted">{name === "desde" ? "Desde" : "Hasta"}</label>
    <input ref={input} id={name} name={name} type="date" min={min} defaultValue={value}
      autoComplete="off" aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-error` : undefined}
      className="mt-1.5 block min-h-11 w-full min-w-0 rounded-home-md border border-home-tab-border bg-home-surface px-2.5 text-sm text-home-ink tabular-nums focus:outline-2 focus:outline-offset-2 focus:outline-home-navy"
      onClick={(event) => {
        try { event.currentTarget.showPicker?.(); } catch { /* The native control remains available. */ }
      }}
      onChange={onChange} />
    {error && <p role="alert" id={`${name}-error`} className="mt-1 text-rose-800">
      {error === "reversed_range" ? "La fecha final debe ser igual o posterior a la inicial." : "Escribe una fecha válida en formato AAAA-MM-DD."}
    </p>}
  </div>;
}
