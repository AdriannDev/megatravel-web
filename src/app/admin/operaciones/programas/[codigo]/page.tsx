import { ArrowLeft, Pencil, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AirlineName } from "../../../../../components/programs/country-airline";
import { verifySession } from "../../../../../lib/auth/dal";
import { formatShortDate } from "../../../../../lib/content/format";
import { formatMtpe, parseMtpe } from "../../../../../lib/content/mtpe";
import { can } from "../../../../../lib/content/permissions";
import { listOperationRows, type OperationRow } from "../../../../../lib/operations/rows";
import { logServerError } from "../../../../../lib/log-server-error";
import { PageHeader } from "../../../_ui/page-header";
import { buttonPrimary, buttonSecondary } from "../../../_ui/styles";
import { AlertLevelBadge } from "../../_ui/alert-level";
import { Panel } from "../../_ui/panel";
import { departurePath, programPath } from "../_programas/catalog";
import { cell, Empty, LoadFailed, Loading, rowLink, Sheet } from "../_programas/sheet";

type Params = Promise<{ codigo: string }>;

const TYPE_LABELS = { bloqueo: "Bloqueo", tarifa_publicada: "Tarifa publicada" } as const;
// Prototype `statusLabels` and `.badge[data-tone]` over the derived status of rules.ts.
const STATUS = {
  abierta: { label: "Abierto", tone: "bg-emerald-50 text-emerald-800" },
  reduccion: { label: "Reducción", tone: "bg-amber-50 text-amber-900" },
  cerrada: { label: "Cerrado", tone: "bg-slate-100 text-mt-secondary" },
  anulada: { label: "Anulado", tone: "bg-rose-50 text-rose-800" },
  vendido: { label: "Vendido", tone: "bg-mt-blue-soft text-mt-blue-dark" },
  sin_cupo: { label: "Sin cupo", tone: "bg-slate-100 text-mt-secondary" },
} as const satisfies Record<OperationRow["status"], { label: string; tone: string }>;

const smallButton = "min-h-11 px-3";

export default function ProgramPage({ params }: { params: Params }) {
  return <Suspense fallback={<Loading>Cargando programa…</Loading>}><ProgramView params={params} /></Suspense>;
}

/** Spec 019 §2 program detail: its departures from today (D8) and the CMS links; no «Simular salida» nor «Editar programa» (D4). */
async function ProgramView({ params }: { params: Params }) {
  const [{ codigo }, { role }] = await Promise.all([params, verifySession()]);
  const code = parseMtpe(decodeURIComponent(codigo));
  const rows = code === null ? [] : await listOperationRows().catch((error) => logServerError("listOperationRows", error, null));
  if (!rows) return <main className="p-4 sm:p-6"><LoadFailed what="el programa" href={programPath(codigo)} /></main>;

  const departures = code === null ? [] : rows.filter((row) => row.mtpe === formatMtpe(code));
  const program = departures[0];
  if (!program) {
    return (
      <main className="p-4 sm:p-6">
        <Empty>Programa sin resultados. <Link href={programPath()} className={rowLink}>Volver a programas</Link></Empty>
      </main>
    );
  }

  const passengers = can("bookings.view", role);
  const cms = `/admin/programas/${encodeURIComponent(program.programId)}`;
  return (
    <main className="grid gap-4 p-4 pb-12 sm:p-6">
      <PageHeader title={program.programName} description={[program.mtpe, program.zone?.name].filter(Boolean).join(" · ")} actions={<>
        <Link href={programPath()} className={buttonSecondary}><ArrowLeft size={15} aria-hidden="true" /> Programas</Link>
        {can("programs.write", role) && <Link href={cms} className={buttonSecondary}><Pencil size={15} aria-hidden="true" /> Editar en el Panel</Link>}
        {can("departures.write", role) && <Link href={`${cms}?seccion=departures`} className={buttonPrimary}><Plus size={16} aria-hidden="true" /> Nueva salida en el Panel</Link>}
      </>} />
      <Panel title="Salidas del programa" subtitle={`${departures.length} ${departures.length === 1 ? "fecha registrada" : "fechas registradas"}`}>
        <Sheet label="Tabla de salidas del programa" headers={["Fecha", "Aerolínea", "Tipo", "Disponibles", "Estatus", "Alerta", ...passengers ? ["Pasajeros"] : []]}>
          {departures.map((row) => (
            <tr key={row.departureId} className="mt-excel-data-row bg-white">
              <td className={`${cell} whitespace-nowrap`}><Link href={departurePath(row.departureId, "datos")} className={rowLink}>{formatShortDate(row.date)}</Link></td>
              <td className={cell}>{row.airline ? <AirlineName {...row.airline} /> : "—"}</td>
              <td className={cell}>{TYPE_LABELS[row.type]}</td>
              <td className={`${cell} tabular-nums`}>{row.available}</td>
              <td className={cell}>
                <span className={`inline-flex min-h-[21px] items-center rounded-[5px] px-1.5 py-0.5 text-xs font-bold ${STATUS[row.status].tone}`}>{STATUS[row.status].label}</span>
              </td>
              <td className="h-px w-[120px] p-0">
                {row.alertLevel ? <AlertLevelBadge level={row.alertLevel} daysLeft={null} /> : <span className="grid h-full place-content-center text-mt-muted">Sin alerta</span>}
              </td>
              {passengers && (
                <td className={cell}>
                  <Link href={departurePath(row.departureId, "pasajeros")} className={`${buttonSecondary} ${smallButton}`}><UsersRound size={15} aria-hidden="true" /> Ver lista</Link>
                </td>
              )}
            </tr>
          ))}
        </Sheet>
      </Panel>
    </main>
  );
}
