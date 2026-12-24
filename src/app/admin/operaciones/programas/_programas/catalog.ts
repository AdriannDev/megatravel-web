import type { OperationRow } from "../../../../../lib/operations/rows";

// Spec 019 §2 «Programas» (operaciones-next/components/operations-views.tsx `Programs`), over the B1 rows.
export const ACTION_LEVELS = ["black", "red", "amber", "gray"] as const;
type ActionLevel = (typeof ACTION_LEVELS)[number];

export type ProgramSummary = {
  programId: string;
  mtpe: string;
  name: string;
  zone: string;
  days: number;
  nights: number;
  departures: number;
  counts: Record<ActionLevel, number>;
};

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es");

/** Prototype `normalize`: the search ignores case and accents and matches any of the fields. */
export function matchesSearch(search: string, ...fields: string[]) {
  return fold(fields.join(" ")).includes(fold(search.trim()));
}

export function programSummaries(rows: readonly OperationRow[]): ProgramSummary[] {
  const programs = new Map<string, ProgramSummary>();
  for (const row of rows) {
    const program = programs.get(row.programId) ?? {
      programId: row.programId, mtpe: row.mtpe, name: row.programName, zone: row.zone?.name ?? "", days: row.days, nights: row.nights,
      departures: 0, counts: { black: 0, red: 0, amber: 0, gray: 0 },
    };
    program.departures++;
    if (row.alertLevel && row.alertLevel in program.counts) program.counts[row.alertLevel as ActionLevel]++;
    programs.set(row.programId, program);
  }
  return [...programs.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/** Prototype `formatDuration`: «10 días / 9 noches». */
export function formatDuration({ days, nights }: { days: number; nights: number }) {
  return `${days} ${days === 1 ? "día" : "días"} / ${nights} ${nights === 1 ? "noche" : "noches"}`;
}

export const OPERATIONS_PATH = "/admin/operaciones";
export const programPath = (mtpe = "") => `${OPERATIONS_PATH}/programas${mtpe && `/${encodeURIComponent(mtpe)}`}`;
/** Departure detail of Task 6 (`/salidas/[id]/[[...vista]]`). */
export const departurePath = (departureId: string, view: "datos" | "pasajeros") =>
  `${OPERATIONS_PATH}/salidas/${encodeURIComponent(departureId)}/${view}`;
