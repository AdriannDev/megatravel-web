"use client";

import { UsersRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AirlineName } from "../../../../../components/programs/country-airline";
import { formatShortDate } from "../../../../../lib/content/format";
import { buttonSecondary } from "../../../_ui/styles";
import { Panel } from "../../_ui/panel";
import { departurePath, matchesSearch } from "../../programas/_programas/catalog";
import { cell, cellMeta, Empty, SearchField, Sheet } from "../../programas/_programas/sheet";
import type { BookingRow } from "./rows";

const HEADERS = ["Programa", "Salida", "Aerolínea", "PAX vendidos", "Notas", "Imágenes", "Pasajeros"];
const count = `${cell} tabular-nums`;

/** «Buscar salida» (prototype `Reservations`): search by Programa, MTPE or aerolínea and open the passenger list. */
export function BookingSearch({ rows }: { rows: BookingRow[] }) {
  const [search, setSearch] = useState("");
  const shown = rows.filter((row) => matchesSearch(search, row.programName, row.mtpe, row.airline?.name ?? ""));
  return (
    <Panel title="Buscar salida" actions={<SearchField value={search} onChange={setSearch} />}>
      {shown.length === 0 ? <Empty>Sin salidas con reservas ingresadas para esta búsqueda.</Empty> : (
        <Sheet label="Salidas para Reservas" headers={HEADERS}>
          {shown.map((row) => (
            <tr key={row.departureId} className="mt-excel-data-row bg-white">
              <td className={cell}><strong className="font-[690]">{row.programName}</strong><small className={cellMeta}>{row.mtpe}</small></td>
              <td className={`${cell} whitespace-nowrap`}>{formatShortDate(row.date)}</td>
              <td className={cell}>{row.airline ? <AirlineName {...row.airline} /> : "—"}</td>
              <td className={count}>{row.sold}</td>
              <td className={count}>{row.notesCount}</td>
              <td className={count}>{row.attachmentsCount}</td>
              <td className={cell}>
                <Link href={departurePath(row.departureId, "pasajeros")} className={`${buttonSecondary} px-3`}><UsersRound size={15} aria-hidden="true" /> Ver lista</Link>
              </td>
            </tr>
          ))}
        </Sheet>
      )}
    </Panel>
  );
}
