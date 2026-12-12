import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departureOperations, departures, destinations, programZones, programs, promotions, quotaHistory, quotaMovements, settings, stateChanges, users, zones } from "../../db/schema";
import { showsLastSeats } from "../operations/rules";
import { type ContentState, retirementDate } from "./rules";
import { addDays, hoursSince, todayIn } from "./time";

// Server-only. Spec 009 §6 `board.ts`: reads for Inicio (R1, R5), the menu badge and the automation panel (R18, RF-48).
// ~2,000 departures at most (not confirmed): one query, tabs and filters in memory, no server pagination.

export const TABS = ["publicadas", "proximas", "borradores", "retiradas", "agotadas", "todas"] as const;
export type Tab = (typeof TABS)[number];
/** RF-61: "próximas a retirarse" = retirement date within this many days of today (agency time zone). */
const RETIRING_WINDOW_DAYS = 7;

export type BoardRow = {
  id: string;
  version: number;
  date: string;
  /** Last day the departure can remain available (rules.ts). */
  retirementDate: string;
  retirementLeadDays: number;
  priceCondition: string;
  priority: number | null;
  state: ContentState;
  quota: number;
  initialQuota: number;
  /** Spec 016 D3: initial quota plus every quota movement (the seats Producto and Reservas have secured). */
  guaranteed: number;
  quotaVisible: boolean;
  lastSeats: boolean;
  lastSeatsSource: "forced" | "automatic" | null;
  lastSeatsThreshold: number;
  opState: (typeof departureOperations.$inferSelect)["opState"] | null;
  priceDouble: number;
  pricePrevious: number | null;
  program: { id: string; mtpeCode: number; title: string; zoneId: string | null; zone: string | null;
    destination: { id: string; name: string } | null; days: number; nights: number };
  promotion: { id: string; label: string; color: string } | null;
};
export type BoardGroup = { program: BoardRow["program"]; minPrice: number; rows: BoardRow[] };
export type BoardFilters = {
  tab: Tab;
  zoneId?: string | null;
  destinationId?: string | null;
  promotionId?: string | null;
  /** "YYYY-MM" of the departure date. */
  month?: string | null;
  /** MTPE code, program title or destination; ignores case and accents. */
  q?: string | null;
};
export type Indicators = {
  programs: number; publishedPrograms: number; published: number; retiringSoon: number; soldOut: number; tabCounts: Record<Tab, number>;
};

/** Current instant, read through time.ts (the only module that reads the clock, spec 002 §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const money = (value: string | null) => (value === null ? null : Number(value));

/** Every departure with its program, zone and promotion, as a row, plus the tabs it falls in. */
async function load() {
  const db = getDb();
  const [[config], rows, links, movements] = await Promise.all([
    db.select({ timezone: settings.timezone }).from(settings),
    db.select({ departure: departures, program: programs, promotion: promotions, destination: { id: destinations.id, name: destinations.name },
      operation: { initialQuota: departureOperations.initialQuota, opState: departureOperations.opState, threshold: departureOperations.lastSeatsThreshold },
    }).from(departures)
      .innerJoin(programs, eq(departures.programId, programs.id))
      .leftJoin(destinations, eq(programs.destinationId, destinations.id))
      .leftJoin(promotions, eq(departures.promotionId, promotions.id))
      .leftJoin(departureOperations, eq(departures.id, departureOperations.departureId))
      .orderBy(departures.date, programs.mtpeCode),
    db.select({ programId: programZones.programId, id: zones.id, name: zones.name }).from(programZones)
      .innerJoin(zones, eq(programZones.zoneId, zones.id)).orderBy(programZones.position, zones.id),
    db.select({ departureId: quotaMovements.departureId, delta: sql<number>`sum(${quotaMovements.delta})::int` })
      .from(quotaMovements).groupBy(quotaMovements.departureId),
  ]);
  const deltas = new Map(movements.map(({ departureId, delta }) => [departureId, delta]));
  const at = now();
  const today = todayIn(config.timezone, at);
  const horizon = addDays(today, RETIRING_WINDOW_DAYS);
  return rows.map(({ departure: d, program: p, promotion, destination, operation }) => {
    const ownZones = links.filter((link) => link.programId === p.id);
    const firstZone = ownZones[0];
    // Operations already persists the net available seats in departures.quota.
    const lastSeatsThreshold = operation?.threshold ?? 3;
    const lastSeats = showsLastSeats({ initialQuota: d.quota, movements: [], bookings: [], lastSeats: d.lastSeats, lastSeatsThreshold });
    const row: BoardRow = {
      id: d.id, version: d.version, date: d.date, retirementDate: retirementDate(d),
      retirementLeadDays: d.retirementLeadDays, priceCondition: d.priceCondition, priority: d.priority,
      state: d.state, quota: d.quota, initialQuota: operation?.initialQuota ?? d.quota, quotaVisible: d.quotaVisible,
      guaranteed: (operation?.initialQuota ?? d.quota) + (deltas.get(d.id) ?? 0),
      lastSeats, lastSeatsThreshold, lastSeatsSource: d.lastSeats ? "forced" : lastSeats ? "automatic" : null, opState: operation?.opState ?? null,
      priceDouble: Number(d.priceDouble), pricePrevious: money(d.pricePrevious),
      program: { id: p.id, mtpeCode: p.mtpeCode, title: p.title, zoneId: firstZone?.id ?? null, zone: firstZone?.name ?? null,
        destination, days: p.days, nights: p.nights },
      promotion: promotion && { id: promotion.id, label: promotion.label, color: promotion.color },
    };
    const tabs: Tab[] = ["todas", ({ borrador: "borradores", publicado: "publicadas", retirado: "retiradas" } as const)[d.state]];
    // Published and not yet retired by the cron: today ≤ retirement date ≤ today + 7.
    if (d.state === "publicado" && today <= row.retirementDate && row.retirementDate <= horizon) tabs.push("proximas");
    if (d.quota === 0) tabs.push("agotadas");
    return { row, tabs, ownZones };
  });
}

/** R1: departures of one tab, filtered; flat by date, or grouped by MTPE with each group's lowest double price. */
export async function listDepartures(filters: BoardFilters & { group: true }): Promise<BoardGroup[]>;
export async function listDepartures(filters: BoardFilters & { group?: false }): Promise<BoardRow[]>;
export async function listDepartures({ tab, zoneId, destinationId, promotionId, month, q, group }: BoardFilters & { group?: boolean }) {
  const query = q ? fold(q.trim()) : "";
  const rows = (await load())
    .filter(({ row, tabs, ownZones }) =>
      tabs.includes(tab) &&
      (!zoneId || ownZones.some((zone) => zone.id === zoneId)) &&
      (!destinationId || row.program.destination?.id === destinationId) &&
      (!promotionId || row.promotion?.id === promotionId) &&
      (!month || row.date.startsWith(`${month}-`)) &&
      (!query || [String(row.program.mtpeCode), row.program.title, row.program.destination?.name ?? ""].some((value) => fold(value).includes(query))))
    .map(({ row }) => row);
  if (!group) return rows;
  const groups = new Map<string, BoardGroup>();
  for (const row of rows) {
    const found = groups.get(row.program.id);
    if (!found) groups.set(row.program.id, { program: row.program, minPrice: row.priceDouble, rows: [row] });
    else {
      found.rows.push(row);
      found.minPrice = Math.min(found.minPrice, row.priceDouble);
    }
  }
  return [...groups.values()].sort((a, b) => a.program.mtpeCode - b.program.mtpeCode);
}

/** R1: each indicator's departure count equals the rows of its tab without filters. */
export async function indicators(): Promise<Indicators> {
  const db = getDb();
  const [rows, total, publishedPrograms] = await Promise.all([load(), db.$count(programs), db.$count(programs, eq(programs.state, "publicado"))]);
  const tabCounts = { publicadas: 0, proximas: 0, borradores: 0, retiradas: 0, agotadas: 0, todas: 0 } satisfies Record<Tab, number>;
  for (const { tabs } of rows) for (const tab of tabs) tabCounts[tab]++;
  return { programs: total, publishedPrograms, published: tabCounts.publicadas, retiringSoon: tabCounts.proximas, soldOut: tabCounts.agotadas, tabCounts };
}

/** R18: menu badge; same count as the «Próximas a retirarse» tab. */
export async function retiringSoonCount(): Promise<number> {
  return (await load()).filter(({ tabs }) => tabs.includes("proximas")).length;
}

/** Spec 014 D3: the signed-in user's email for the menu footer and the avatar (the session only carries id and role). */
export async function userEmail(userId: string): Promise<string | null> {
  const [row] = await getDb().select({ email: users.email }).from(users).where(eq(users.id, userId));
  return row?.email ?? null;
}

/** R1/R3: every promotion in the catalog (assigned or not), ordered for Inicio filters and inline selector. */
export function listPromotions() {
  return getDb()
    .select({
      id: promotions.id,
      label: promotions.label,
      color: promotions.color,
      startsOn: promotions.startsOn,
      endsOn: promotions.endsOn,
    })
    .from(promotions)
    .orderBy(asc(promotions.label), asc(promotions.startsOn), asc(promotions.id));
}

/**
 * R18 (RF-48): quota changes and automatic retirements of the last `days` days, newest first.
 * State changes outlive their entity, so MTPE, title and date are null when it was deleted.
 */
export async function automationLog({ days }: { days: number }) {
  const db = getDb();
  const since = new Date(now().getTime() - days * 24 * 3_600_000);
  const departureProgram = sql`coalesce(${departures.programId}, ${stateChanges.entityId})`;
  const [quotas, retirements] = await Promise.all([
    db.select({
      id: quotaHistory.id, changedAt: quotaHistory.changedAt, source: quotaHistory.source, actor: quotaHistory.actor,
      oldQuota: quotaHistory.oldQuota, newQuota: quotaHistory.newQuota,
      departureId: departures.id, date: departures.date, mtpeCode: programs.mtpeCode, title: programs.title,
    }).from(quotaHistory)
      .innerJoin(departures, eq(quotaHistory.departureId, departures.id))
      .innerJoin(programs, eq(departures.programId, programs.id))
      .where(gte(quotaHistory.changedAt, since))
      .orderBy(desc(quotaHistory.changedAt), desc(quotaHistory.id)),
    db.select({
      id: stateChanges.id, changedAt: stateChanges.changedAt, entity: stateChanges.entity, entityId: stateChanges.entityId,
      reason: stateChanges.reason, actor: stateChanges.actor, date: departures.date, mtpeCode: programs.mtpeCode, title: programs.title,
    }).from(stateChanges)
      .leftJoin(departures, and(eq(stateChanges.entity, "departure"), eq(stateChanges.entityId, departures.id)))
      .leftJoin(programs, eq(programs.id, departureProgram))
      .where(and(eq(stateChanges.source, "automatico"), eq(stateChanges.toState, "retirado"), gte(stateChanges.changedAt, since)))
      .orderBy(desc(stateChanges.changedAt), desc(stateChanges.id)),
  ]);
  return { quotas, retirements };
}
