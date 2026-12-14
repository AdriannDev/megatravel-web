"use client";

import { useState } from "react";
import type { AlertItem } from "../../../../../lib/operations/alert-list";
import type { AlertLevel } from "../../../../../lib/operations/rules";
import { PageHeader } from "../../../_ui/page-header";
import { field } from "../../../_ui/styles";
import { alertLevels } from "../../_ui/alert-level";
import { AlertTable } from "../../_ui/alert-table";
import { Panel } from "../../_ui/panel";

const ACTION_LEVELS = ["black", "red", "amber", "gray"] as const;
// Prototype `.alert-level[data-alert-level]`: fill, AA ink and accent border/ring of each level (literal classes for Tailwind).
const CARD_TONE = {
  black: "bg-mt-alert-black text-mt-alert-black-ink border-mt-alert-black-accent hover:ring-mt-alert-black-accent aria-pressed:ring-mt-alert-black-accent",
  red: "bg-mt-alert-red text-mt-alert-red-ink border-mt-alert-red-accent hover:ring-mt-alert-red-accent aria-pressed:ring-mt-alert-red-accent",
  amber: "bg-mt-alert-amber text-mt-alert-amber-ink border-mt-alert-amber-accent hover:ring-mt-alert-amber-accent aria-pressed:ring-mt-alert-amber-accent",
  gray: "bg-mt-alert-gray text-mt-alert-gray-ink border-mt-alert-gray-accent hover:ring-mt-alert-gray-accent aria-pressed:ring-mt-alert-gray-accent",
} as const;

type Filter = AlertLevel | "";

/** Prototype `Alerts`: every pending deadline by default (not the attended ones), or one level. */
export function visibleAlerts(alerts: readonly AlertItem[], level: Filter) {
  return alerts.filter((alert) => level ? alert.level === level : alert.level !== "done");
}

/** Spec 019 §2 «Alertas»: level cards that filter, «Nivel de alerta» and «Plazos por salida». */
export function AlertBoard({ alerts }: { alerts: AlertItem[] }) {
  const [level, setLevel] = useState<Filter>("");
  const rows = visibleAlerts(alerts, level);
  const departures = new Set(rows.map(({ departureId }) => departureId)).size;
  return (
    <>
      <PageHeader title="Alertas de acción" description="Consulta plazos de devolución y abre la ficha de la salida para registrar su gestión." actions={
        <label className="grid min-w-[220px] gap-1 text-xs font-[650] text-mt-secondary">
          Nivel de alerta
          <select value={level} onChange={(event) => setLevel(event.target.value as Filter)} className={field}>
            <option value="">Todos los pendientes</option>
            {Object.entries(alertLevels).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      } />
      <div role="group" aria-label="Filtrar por nivel de alerta" className="grid grid-cols-4 gap-[9px]">
        {ACTION_LEVELS.map((key) => (
          <button key={key} type="button" data-alert-level={key} aria-pressed={level === key} onClick={() => setLevel(level === key ? "" : key)}
            className={`grid min-h-[85px] cursor-pointer content-start gap-[3px] rounded-[9px] border px-3 py-2.5 text-left ring-offset-0 hover:ring-2 aria-pressed:ring-2 ${CARD_TONE[key]}`}>
            <strong className="text-[13px] font-bold">{key === "black" ? "Negra · Vencida" : alertLevels[key].label}</strong>
            <span className="text-xs">{alertLevels[key].range}</span>
            <small className="text-xs font-[670]">{alertLevels[key].action}</small>
          </button>
        ))}
      </div>
      <Panel title="Plazos por salida" subtitle={`${rows.length} plazos · ${departures} salidas`}>
        <AlertTable rows={rows} />
      </Panel>
    </>
  );
}
