"use client";

/**
 * ConfirmDelete — two-step delete with cascade count (spec 018 UX2; look of the prototype `ConfirmDeleteDialog`).
 *
 * Drop-in for the current flows (programs, departures in batch, promotions, catalogs): mount it to open it.
 * Step 1 calls `preview()` and shows what will be deleted; step 2 sends that same `{ counts, token }` to `confirm()`.
 * A `conflict` (the data changed since the preview) reloads the count and asks for confirmation again.
 *
 * Props:
 * - `title` (string): e.g. «Eliminar Grecia clásica».
 * - `description?` (ReactNode): e.g. «MTPE-10038 · Esta eliminación es permanente».
 * - `preview()`: step 1, e.g. `() => previewDelete("program", id)`; resolves `{ counts, token }` or `{ error }`.
 * - `confirm(confirmation)`: step 2, e.g. `(c) => confirmDelete("program", id, c)`; resolves `{ deleted }` or `{ error }`.
 * - `onDeleted()`: after the deletion (close, move focus, `router.refresh()`).
 * - `onClose()`: «Cancelar», «Cerrar», Escape or the backdrop; ignored while deleting.
 * - `labels?` (Record<table, label>): names of the counted tables; defaults cover the content tables.
 * - `confirmLabel?` (string): text of the confirm button, «Eliminar» by default.
 */
import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Confirmation } from "@/lib/content/delete";
import { AdminDialog } from "./dialog";
import { buttonDanger, buttonSecondary } from "./styles";

type Failure = { error: string };

type ConfirmDeleteProps = {
  title: string;
  description?: ReactNode;
  preview: () => Promise<Confirmation | Failure>;
  confirm: (confirmation: Confirmation) => Promise<{ deleted: unknown } | Failure>;
  onDeleted: () => void;
  onClose: () => void;
  labels?: Record<string, string>;
  confirmLabel?: string;
};

const TABLES: Record<string, string> = {
  airlines: "Aerolíneas", banner_slides: "Diapositivas", banners: "Banners", cities: "Ciudades", countries: "Países",
  cruise_lines: "Navieras", departures: "Salidas", destinations: "Destinos", itinerary_days: "Días de itinerario",
  optional_tours: "Tours opcionales", program_airlines: "Aerolíneas del programa", program_categories: "Categorías",
  program_countries: "Países del programa", program_hotels: "Hoteles", program_list_items: "Elementos de las listas",
  program_rates: "Tarifas", program_related: "Programas relacionados", programs: "Programas", promotions: "Promociones",
  quota_history: "Registros de cupos", supplements: "Suplementos", tours: "Tours", zones: "Zonas",
};

const MESSAGES: Record<string, string> = {
  forbidden: "Tu rol no permite realizar esta acción",
  conflict: "Los datos cambiaron. Revisa el recuento actual antes de eliminar",
  connection: "No pudimos confirmar la eliminación. Revisa los datos actuales antes de reintentar",
};
const LOAD_FAILED = "No se pudo cargar el recuento";

type Phase = "loading" | "ready" | "deleting";

export function ConfirmDelete({ title, description, preview, confirm, onDeleted, onClose, labels = TABLES, confirmLabel = "Eliminar" }: ConfirmDeleteProps) {
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState("");
  const request = useRef(0);

  function fetchPreview(current: number) {
    void preview().catch(() => ({ error: "load" })).then((result) => {
      if (current !== request.current) return;
      setPhase("ready");
      if ("counts" in result) setConfirmation(result);
      else setError(MESSAGES[result.error] ?? LOAD_FAILED);
    });
  }

  function load(warning = "") {
    setPhase("loading");
    setConfirmation(undefined);
    setError(warning);
    fetchPreview(++request.current);
  }

  // Step 1 runs once per mount: a different entity means a new dialog.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => fetchPreview(++request.current), []);

  function remove() {
    if (!confirmation || phase !== "ready") return;
    const current = ++request.current;
    setPhase("deleting");
    setError("");
    void confirm(confirmation).catch(() => ({ error: "connection" })).then((result) => {
      if (current !== request.current) return;
      if ("deleted" in result) return onDeleted();
      if (result.error === "conflict") return load(MESSAGES.conflict);
      setPhase("ready");
      setConfirmation(undefined);
      setError(MESSAGES[result.error] ?? MESSAGES.connection);
    });
  }

  const deleting = phase === "deleting";
  const retry = error && !confirmation && phase === "ready";

  return (
    <AdminDialog alert busy={deleting} title={title} onClose={onClose}
      description={description}
      footer={<>
        <button type="button" data-initial-focus className={buttonSecondary} disabled={deleting} onClick={onClose}>Cancelar</button>
        {retry && <button type="button" className={buttonSecondary} onClick={() => load()}>
          {error === MESSAGES.connection ? "Ver datos actuales" : "Reintentar"}</button>}
        <button type="button" className={buttonDanger} disabled={!confirmation || phase !== "ready"} onClick={remove}>
          <Trash2 className="size-4" aria-hidden="true" />{confirmLabel}</button>
      </>}>
      <div className="grid gap-3">
        <p className="flex items-center gap-2 font-semibold text-rose-800">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-700">
            <Trash2 className="size-4" aria-hidden="true" />
          </span>
          Se eliminará de forma permanente:
        </p>
        {confirmation && (
          <dl className="grid divide-y divide-mt-border rounded-xl border border-mt-border">
            {Object.entries(confirmation.counts).map(([table, count]) => (
              <div key={table} className="flex justify-between gap-3 px-3 py-2">
                <dt className="text-mt-secondary">{labels[table] ?? table}</dt>
                <dd className="font-bold tabular-nums text-mt-ink">{count}</dd>
              </div>
            ))}
          </dl>
        )}
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">{error}</p>}
        <p role="status" className="text-mt-muted empty:hidden">
          {phase === "loading" ? "Cargando recuento…" : deleting ? "Eliminando…" : ""}
        </p>
      </div>
    </AdminDialog>
  );
}
