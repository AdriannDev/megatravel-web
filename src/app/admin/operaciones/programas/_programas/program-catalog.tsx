"use client";

import Link from "next/link";
import { useState } from "react";
import { Panel } from "../../_ui/panel";
import { alertLevels, alertTone } from "../../_ui/alert-level";
import { ACTION_LEVELS, formatDuration, matchesSearch, programPath, type ProgramSummary } from "./catalog";
import { cell, Empty, rowLink, SearchField, Sheet } from "./sheet";

const HEADERS = ["MTPE", "Programa", "Zona", "Duración", "Salidas", ...ACTION_LEVELS.map((level) => `Alerta ${alertLevels[level].label.toLowerCase()}`)];

/** «Catálogo de programas»: search by Programa, MTPE or zona and departures per alert level (prototype `Programs`). */
export function ProgramCatalog({ programs }: { programs: ProgramSummary[] }) {
  const [search, setSearch] = useState("");
  const shown = programs.filter((program) => matchesSearch(search, program.name, program.mtpe, program.zone));
  return (
    <Panel title="Catálogo de programas" actions={<SearchField value={search} onChange={setSearch} placeholder="Programa, MTPE o zona" />}>
      {shown.length === 0 ? <Empty /> : (
        <div className="[&_th:nth-last-child(-n+4)]:text-center">
          <Sheet label="Programas registrados" headers={HEADERS}>
            {shown.map((program) => (
              <tr key={program.programId} className="mt-excel-data-row bg-white">
                <td className={`${cell} whitespace-nowrap`}>{program.mtpe}</td>
                <td className={cell}><Link href={programPath(program.mtpe)} className={rowLink}>{program.name}</Link></td>
                <td className={cell}>{program.zone || "—"}</td>
                <td className={`${cell} whitespace-nowrap`}>{formatDuration(program)}</td>
                <td className={`${cell} tabular-nums`}>{program.departures}</td>
                {ACTION_LEVELS.map((level) => {
                  const count = program.counts[level];
                  return (
                    <td key={level} data-alert-level={count > 0 ? level : undefined}
                      className={`${cell} text-center font-[750] tabular-nums ${count > 0 ? alertTone[level] : "text-mt-muted"}`}>
                      {count}
                    </td>
                  );
                })}
              </tr>
            ))}
          </Sheet>
        </div>
      )}
    </Panel>
  );
}
