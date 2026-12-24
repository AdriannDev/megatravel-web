import { eq } from "drizzle-orm";
import { Suspense } from "react";
import { getDb } from "../../../../db/client";
import { users } from "../../../../db/schema";
import { verifySession } from "../../../../lib/auth/dal";
import { can } from "../../../../lib/content/permissions";
import { todayIn } from "../../../../lib/content/time";
import { listOperationRows } from "../../../../lib/operations/rows";
import { logServerError } from "../../../../lib/log-server-error";
import { Consolidated } from "./_consolidado/consolidated";
import { optionalColumnIds } from "./_consolidado/model";

export const instant = false;

type Params = Record<string, string | string[] | undefined>;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const dateParam = (value: Params[string]) => typeof value === "string" && DATE.test(value) ? value : undefined;

/** Spec 019 «Consolidado»: departures from today (Lima) on; «Desde/Hasta» (`?desde=&hasta=`) read past ones too (D8). */
export default async function ConsolidadoPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { role, userId } = await verifySession();
  const params = await searchParams;
  const range = Object.fromEntries(Object.entries({ from: dateParam(params.desde), to: dateParam(params.hasta) })
    .filter(([, value]) => value !== undefined)) as { from?: string; to?: string };
  const permissions = {
    canEdit: can("operations.write", role), canEditState: can("operations.state", role), canSeePassengers: can("bookings.view", role),
  };
  return (
    <main className="grid gap-4 p-4 pb-12 sm:p-6">
      <Suspense fallback={<p role="status" className="min-h-24 rounded-2xl border border-mt-border bg-white p-5 text-sm text-mt-muted">Cargando salidas…</p>}>
        <ConsolidatedRows range={range} userId={userId} {...permissions} />
      </Suspense>
    </main>
  );
}

async function ConsolidatedRows({ range, userId, ...permissions }: {
  range: { from?: string; to?: string }; userId: string; canEdit: boolean; canEditState: boolean; canSeePassengers: boolean;
}) {
  const result = await Promise.all([
    listOperationRows(range),
    getDb().select({ consolidatedColumns: users.consolidatedColumns }).from(users).where(eq(users.id, userId)),
  ]).catch((error) => logServerError("loadConsolidated", error, null));
  if (!result) return (
    <div className="grid justify-items-start gap-2">
      <p role="alert" className="text-sm text-rose-800">No se pudo cargar esta sección.</p>
      <form action="/admin/operaciones/consolidado" method="get"><button className="min-h-11 text-sm font-bold text-mt-blue underline">Reintentar</button></form>
    </div>
  );
  const [rows, [preferences]] = result;
  const initialColumns = optionalColumnIds(preferences?.consolidatedColumns ?? []);
  return <Consolidated rows={rows} today={todayIn("America/Lima")} range={range} initialColumns={initialColumns} {...permissions} />;
}
