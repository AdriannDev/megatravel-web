import { and, asc, eq, gte, lte, notInArray, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "../../db/client";
import {
  airlines, bookings, departureOperations, departures, operationAttachments, operationDeadlines, operationNotes,
  passengers, programAirlines, programs, programZones, quotaMovements, settings, zones,
} from "../../db/schema";
import { formatMtpe } from "../content/mtpe";
import { isDate, isId } from "../content/programs";
import { isDepartureAvailable } from "../content/rules";
import { todayIn } from "../content/time";
import { publicMediaUrl } from "../media/storage";
import { operationActor } from "./audit";
import {
  airDeadline, alertsFor, availableSeats, currentQuota, derivedStatus, heldSeats, ptDeadline, showsLastSeats, soldSeats,
  type AlertLevel, type DerivedStatus,
} from "./rules";

export type OperationRow = {
  departureId: string;
  programId: string;
  mtpe: string;
  programName: string;
  tier: (typeof programs.$inferSelect)["tier"];
  zone: { id: string; name: string } | null;
  airline: { iata: string; name: string; logoUrl?: string | null; logoBg?: string | null } | null;
  route: string;
  date: string;
  days: number;
  nights: number;
  type: "bloqueo" | "tarifa_publicada";
  opState: "abierta" | "reduccion" | "cerrada" | "anulada";
  stateReason: string | null;
  initialQuota: number;
  guaranteed: number;
  sold: number;
  held: number;
  available: number;
  status: DerivedStatus;
  alertLevel: AlertLevel | null;
  airDeadline: string | null;
  ptDeadline: string | null;
  internalPrice: number | null;
  pt: string | null;
  ptQty: number | null;
  threshold: number;
  webVisible: boolean;
  webLabel: string;
  notesCount: number;
  attachmentsCount: number;
  departureVersion: number;
  operationVersion: number;
};

type RulesInput = Parameters<typeof alertsFor>[0];
type DateRange = { from?: string; to?: string };

const lima = "America/Lima";
const rowActor = cache(() => operationActor("operations.view"));
const rowsRequest = cache(() => {
  const now = new Date();
  return { now, today: todayIn(lima, now), upcomingRows: undefined as ReturnType<typeof queryOperationRows> | undefined };
});

const alertInputs = {
  movements: sql<RulesInput["movements"]>`(
    select coalesce(jsonb_agg(jsonb_build_object('delta', ${quotaMovements.delta})), '[]'::jsonb)
    from ${quotaMovements} where ${quotaMovements.departureId} = ${departures.id}
  )`,
  activeSeats: sql<RulesInput["bookings"][number]["passengers"]>`(
    select coalesce(jsonb_agg(jsonb_build_object('status', ${passengers.status})), '[]'::jsonb)
    from ${passengers} inner join ${bookings} on ${passengers.bookingId} = ${bookings.id}
    where ${bookings.departureId} = ${departures.id} and ${bookings.status} = 'activa'
      and ${bookings.kind} = 'reserva' and ${passengers.status} = 'activo'
  )`,
  activeHolds: sql<RulesInput["bookings"]>`(
    select coalesce(jsonb_agg(jsonb_build_object(
      'status', ${bookings.status}, 'kind', ${bookings.kind}, 'heldSeats', ${bookings.heldSeats}, 'passengers', '[]'::jsonb
    )), '[]'::jsonb)
    from ${bookings} where ${bookings.departureId} = ${departures.id} and ${bookings.status} = 'activa' and ${bookings.kind} = 'separacion'
  )`,
  deadlines: sql<RulesInput["deadlines"]>`(
    select coalesce(jsonb_agg(jsonb_build_object('id', ${operationDeadlines.id}, 'label', ${operationDeadlines.label},
      'dueOn', ${operationDeadlines.dueOn}, 'closedAt', ${operationDeadlines.closedAt})), '[]'::jsonb)
    from ${operationDeadlines} where ${operationDeadlines.departureId} = ${departures.id}
  )`,
};

async function queryOperationRows(now: Date, today: string, scope: SQL | undefined) {
  const db = getDb();
  const primaryZone = db.select({ id: zones.id, name: zones.name }).from(programZones)
    .innerJoin(zones, eq(programZones.zoneId, zones.id)).where(eq(programZones.programId, programs.id))
    .orderBy(programZones.position, zones.id).limit(1).as("primary_zone");
  const primaryAirline = db.select({ iata: airlines.iata, name: airlines.name, logoKey: airlines.logoKey, logoBg: airlines.logoBg }).from(programAirlines)
    .innerJoin(airlines, eq(programAirlines.targetId, airlines.id))
    .where(and(eq(programAirlines.programId, programs.id), sql`${airlines.iata} is not null`))
    .orderBy(airlines.name, airlines.id).limit(1).as("primary_airline");

  // Combine the source data and inventory in one snapshot. Passenger data is limited to seat statuses.
  const rows = await db.select({
    departure: departures, operation: departureOperations, program: {
      mtpe: programs.mtpeCode, name: programs.title, state: programs.state, route: programs.airRoute,
      days: programs.days, nights: programs.nights, tier: programs.tier,
    },
    zone: { id: primaryZone.id, name: primaryZone.name },
    airline: { iata: primaryAirline.iata, name: primaryAirline.name, logoKey: primaryAirline.logoKey, logoBg: primaryAirline.logoBg },
    timezone: settings.timezone,
    notesCount: db.$count(operationNotes, eq(operationNotes.departureId, departures.id)),
    attachmentsCount: db.$count(operationAttachments, eq(operationAttachments.departureId, departures.id)),
    ...alertInputs,
  }).from(departures)
    .innerJoin(departureOperations, eq(departureOperations.departureId, departures.id))
    .innerJoin(programs, eq(departures.programId, programs.id))
    .leftJoinLateral(primaryZone, sql`true`)
    .leftJoinLateral(primaryAirline, sql`true`)
    .leftJoin(settings, eq(settings.id, 1))
    .where(scope).orderBy(asc(departures.date), asc(programs.mtpeCode), asc(departures.id));

  return rows.map(({ departure, operation, program, zone, airline, timezone, movements, activeSeats, activeHolds, deadlines, notesCount, attachmentsCount }) => {
    const data = {
      ...operation, id: departure.id, date: departure.date, movements, deadlines,
      bookings: [{ status: "activa" as const, passengers: activeSeats }, ...activeHolds],
    };
    const available = availableSeats(data);
    const air = airDeadline(data);
    const alerts = alertsFor(data, today);
    const alertLevel = alerts.find(({ level }) => level !== "done" && level !== "outside" && level !== "missing")?.level
      ?? alerts.find(({ deadline, level }) => deadline?.id === air?.id || level === "missing")?.level ?? null;
    const webVisible = program.state === "publicado" && isDepartureAvailable(departure, { timezone: timezone ?? lima, now });
    const lastSeats = showsLastSeats({ ...data, lastSeats: departure.lastSeats });
    const webLabel = !webVisible ? "No visible en web" : lastSeats ? "Últimos cupos" : departure.quotaVisible
      ? `${available} ${operation.type === "tarifa_publicada" ? "referenciales" : "disponibles"}` : "Visible en web";

    const row: OperationRow = {
      departureId: departure.id, programId: departure.programId, mtpe: formatMtpe(program.mtpe), programName: program.name, tier: program.tier,
      zone, airline: airline?.iata ? {
        iata: airline.iata, name: airline.name, logoUrl: airline.logoKey ? publicMediaUrl(airline.logoKey) : null, logoBg: airline.logoBg,
      } : null,
      route: program.route ?? "", date: departure.date, days: program.days, nights: program.nights,
      type: operation.type, opState: operation.opState, stateReason: operation.stateReason, initialQuota: operation.initialQuota,
      guaranteed: currentQuota(data), sold: soldSeats(data), held: heldSeats(data), available, status: derivedStatus(data), alertLevel,
      airDeadline: air?.dueOn ?? null, ptDeadline: ptDeadline(data) ?? null, internalPrice: operation.internalPrice === null ? null : Number(operation.internalPrice),
      pt: operation.pt, ptQty: operation.ptQty, threshold: operation.lastSeatsThreshold, webVisible, webLabel,
      notesCount, attachmentsCount,
      departureVersion: departure.version, operationVersion: operation.version,
    };
    return { row, alerts, today };
  });
}

const rowsForRange = cache((from: string, to: string | undefined) => {
  const request = rowsRequest();
  const rows = queryOperationRows(request.now, request.today, and(gte(departures.date, from), to ? lte(departures.date, to) : undefined));
  if (from === request.today && to === undefined) request.upcomingRows = rows;
  return rows;
});

/** Shared read for the row and alert views. */
export async function operationRowsWithAlerts({ from, to }: DateRange = {}) {
  if (!await rowActor()) return [];
  if ((from !== undefined && !isDate(from)) || (to !== undefined && !isDate(to))) return [];
  return rowsForRange(from ?? rowsRequest().today, to);
}

export const upcomingOperationAlerts = cache(async () => {
  if (!await rowActor()) return [];
  const { today, upcomingRows } = rowsRequest();
  // Reuse the upcoming rows when the page has already requested them.
  if (upcomingRows) return (await upcomingRows).map(({ row, alerts }) => ({ programName: row.programName, alerts }));

  const rows = await getDb().select({
    id: departures.id, date: departures.date, programName: programs.title,
    type: departureOperations.type, opState: departureOperations.opState,
    initialQuota: departureOperations.initialQuota, airLeadDays: departureOperations.airLeadDays,
    ...alertInputs,
  }).from(departures)
    .innerJoin(departureOperations, eq(departureOperations.departureId, departures.id))
    .innerJoin(programs, eq(departures.programId, programs.id))
    .where(and(gte(departures.date, today), eq(departureOperations.type, "bloqueo"),
      notInArray(departureOperations.opState, ["cerrada", "anulada"])));

  return rows.map(({ programName, activeSeats, activeHolds, ...row }) => ({
    programName,
    alerts: alertsFor({ ...row, bookings: [{ status: "activa", passengers: activeSeats }, ...activeHolds] }, today),
  }));
});

export async function listOperationRows(opts?: DateRange): Promise<OperationRow[]> {
  return (await operationRowsWithAlerts(opts)).map(({ row }) => row);
}

export async function operationRowByDeparture(departureId: string): Promise<OperationRow | null> {
  if (!await operationActor("operations.view") || !isId(departureId)) return null;
  const now = new Date();
  const [data] = await queryOperationRows(now, todayIn(lima, now), eq(departures.id, departureId));
  return data?.row ?? null;
}
