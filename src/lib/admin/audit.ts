import { type SQL, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { banners, cmsAuditEvents, departures, mediaAssets, operationAudit, programs, quotaHistory, quotaMovements, stateChanges, users } from "../../db/schema";
import type { Session } from "../auth/session";

type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
type CmsEvent = typeof cmsAuditEvents.$inferInsert;
export type CmsAuditEntry = Pick<CmsEvent, "actor" | "entity" | "entityId" | "action" | "record"> & {
  summary?: { fields: readonly string[] };
};

const FIELD_LABELS: Record<string, string> = {
  active: "Acceso", role: "Rol", displayName: "Nombre", email: "Correo",
  contactLabel: "Etiqueta de contacto", whatsapp: "WhatsApp", generalTermsUrl: "Términos generales",
  defaultConditions: "Condiciones globales", defaultHotelNotes: "Notas globales de hoteles",
  defaultRateNotes: "Notas globales de tarifas", defaultSupplementNotes: "Notas globales de suplementos",
  legalNotice: "Aviso legal", hotelNotes: "Notas de hoteles", rateNotes: "Notas de tarifas",
  supplementNotes: "Notas de suplementos", conditions: "Condiciones", useGlobalConditions: "Modo de condiciones",
  mtpeCode: "Código MTPE", title: "Título", days: "Días", nights: "Noches", destination: "Destino", destinationId: "Destino",
  categoryId: "Categoría", tier: "Categoría", cities: "Ciudades", flightLabelTyped: "Etiqueta de vuelo", flightLabel: "Etiqueta de vuelo", airRoute: "Ruta aérea",
  bookingUrl: "Enlace de reserva", descriptionUrl: "Enlace de descripción", reelUrl: "Enlace del reel",
  reelCaption: "Texto del reel", relatedSubtitle: "Subtítulo de relacionados", embedUrl: "Enlace incrustado",
  origin: "Origen", cruiseLineId: "Naviera", newBadgeEnabled: "Distintivo Nuevo",
  newBadgeLabel: "Texto del distintivo", newBadgeEndsOn: "Fin del distintivo",
  date: "Fecha", retirementLeadDays: "Antelación de retiro", priceCondition: "Condición del precio",
  priority: "Prioridad", quotaVisible: "Visibilidad del cupo", quota: "Cupo", lastSeats: "Últimos cupos",
  priceDouble: "Precio en doble", pricePrevious: "Precio anterior", promotionId: "Promoción",
  name: "Nombre", code: "Código", countryId: "País", flagUrl: "Bandera", activeFrom: "Inicio de vigencia",
  activeTo: "Fin de vigencia", label: "Etiqueta", state: "Estado", position: "Posición",
  order: "Orden", slides: "Diapositivas", slots: "Medios del programa", downloads: "Descargables",
  alt: "Texto alternativo", filename: "Nombre de archivo", posts: "Entradas", programs: "Programas",
  departures: "Salidas", media: "Medios", blocks: "Bloques", itinerary: "Itinerario",
  includes: "Incluye", excludes: "No incluye", hotels: "Hoteles", rates: "Tarifas", supplements: "Suplementos",
  tours: "Tours opcionales", sharedTours: "Tours del catálogo", related: "Programas relacionados",
  zones: "Zonas", countries: "Países", airlines: "Aerolíneas", lists: "Incluye, no incluye y condiciones",
  cardPromotions: "Promociones de la tarjeta", metadata: "Metadatos", color: "Color", style: "Estilo",
  design: "Diseño de etiqueta",
  startsOn: "Inicio de vigencia", endsOn: "Fin de vigencia", tags: "Etiquetas", iataCode: "Código IATA",
  isoCode: "Código ISO", flagKey: "Bandera", logoKey: "Logotipo", body: "Descripción", city: "Ciudad",
  amount: "Precio", mediaAssetId: "Medio", slot: "Ubicación", subtitle: "Subtítulo", mobileMediaAssetId: "Medio móvil",
  linkUrl: "Enlace", eyebrow: "Antetítulo", buttonLabel: "Texto del botón", countdownEndsAt: "Fin de la cuenta regresiva",
  countdownEnabled: "Cuenta regresiva", popupFormat: "Formato de pop-up", popupKind: "Tipo de pop-up",
  popupFrequency: "Frecuencia del pop-up", popupDelaySeconds: "Demora del pop-up", message: "Mensaje",
  iata: "Código IATA", iso2: "Código ISO", logoBg: "Fondo del logotipo",
  hero: "Imagen principal", card: "Imagen de tarjeta", gallery: "Galería", visual: "Recurso visual", passenger: "Imagen de pasajeros",
  word: "Descargable Word", pdf: "Descargable PDF", social: "Contenido para redes",
};

function auditValues(entry: CmsAuditEntry) {
  const { actor, action, entity, entityId, summary } = entry;
  let record: string | SQL | null = entry.record ?? null;
  if (record === null && entity === "program") {
    record = sql`(select 'MTPE-' || mtpe_code from ${programs} where id = ${entityId})`;
  }
  if (record === null && entity === "departure") {
    record = sql`(select 'MTPE-' || mtpe_code || ' · ' || date::text
      from ${departures} join ${programs} on programs.id = departures.program_id
      where departures.id = ${entityId})`;
  }
  if (record === null && entity === "user") {
    record = sql`(select coalesce(nullif(display_name, ''), email) from ${users} where id = ${entityId})`;
  }
  if (record === null && entity === "banner") {
    record = sql`(select coalesce(title, nullif(alt, ''), slot::text) from ${banners} where id = ${entityId})`;
  }
  if (record === null && entity === "media") {
    record = sql`(select title from ${mediaAssets} where id = ${entityId})`;
  }
  const fields = summary?.fields.filter((field) => Object.hasOwn(FIELD_LABELS, field));
  return {
    actor, action, entity, entityId, record, summary: fields?.length ? { fields } : null,
  };
}

export async function recordCmsAudit(tx: DbTx, entry: CmsAuditEntry): Promise<void> {
  await tx.insert(cmsAuditEvents).values(auditValues(entry));
}

export async function recordCmsAudits(tx: DbTx, entries: readonly CmsAuditEntry[]): Promise<void> {
  if (entries.length) await tx.insert(cmsAuditEvents).values(entries.map(auditValues));
}

type AuditFilters = { from?: string; to?: string; actor?: string; action?: string; record?: string; cursor?: string };
const SOURCES = ["cms", "state", "quota", "operation"] as const;
type Source = (typeof SOURCES)[number];
export type AuditRow = { key: string; timestamp: string; actor: string; action: string; record: string; summary: string };
type Projected = {
  source: Source; id: string; timestamp: string; actor: string; action: string; record: string;
  detail: string | null; summary: CmsEvent["summary"];
};

async function auditProjection(session: Session) {
  // The writer also runs in the standalone Mega Blog process.
  const { can } = await import("../content/permissions");
  if (!can("audit.read", session.role)) {
    const { ForbiddenError } = await import("../auth/dal");
    throw new ForbiddenError("FORBIDDEN");
  }
  return sql`
    with departure_labels as (
      select departures.id, 'MTPE-' || mtpe_code || ' · ' || date::text as label
      from ${departures} join ${programs} on programs.id = departures.program_id
    ), deleted_users as (
      select distinct on (entity_id) entity_id as user_id, record as label
      from ${cmsAuditEvents}
      where entity = 'user' and action = 'baja' and nullif(record, '') is not null
      order by entity_id, timestamp desc, id desc
    ), events as (
      select 'cms' as source, c.id, c.timestamp, c.actor as actor_id, c.action::text,
        coalesce(nullif(c.record, ''), deleted.label, c.entity_id) as record, null::text as detail, c.summary
      from ${cmsAuditEvents} c
      left join deleted_users deleted on c.entity = 'user' and deleted.user_id = c.entity_id
      where ${session.role === "administrador"} or c.entity <> 'user'
      union all
      select 'state', s.id, s.changed_at, s.actor, 'estado',
        coalesce('MTPE-' || p.mtpe_code, d.label, s.entity_id::text),
        s.from_state::text || ' → ' || s.to_state::text || ' · ' || s.source::text, null
      from ${stateChanges} s
      left join ${programs} p on s.entity = 'program' and p.id = s.entity_id
      left join departure_labels d on s.entity = 'departure' and d.id = s.entity_id
      union all
      select 'quota', q.id, q.changed_at, q.actor, 'cupo', coalesce(d.label, q.departure_id::text),
        coalesce(q.old_quota::text, '—') || ' → ' || coalesce(q.new_quota::text, '—') || ' · ' || q.source::text, null
      from ${quotaHistory} q left join departure_labels d on d.id = q.departure_id
      union all
      select 'operation', a.id, a.at, a.actor, 'movimiento', coalesce(d.label, m.departure_id::text, a.entity_id::text),
        concat_ws(' · ', case m.kind when 'ampliacion' then 'Ampliación' when 'devuelto' then 'Devuelto'
          when 'no_devuelto' then 'No devuelto' else 'Movimiento de cupo' end, m.delta::text, m.origin::text), null
      from ${operationAudit} a
      left join ${quotaMovements} m on m.id = a.entity_id
      left join departure_labels d on d.id = m.departure_id
      where a.entity = 'movement' and a.action = 'alta'
    ), visible as (
      select events.*, coalesce(nullif(u.display_name, ''), u.email, deleted.label, actor_id) as actor
      from events left join ${users} u on u.id::text = events.actor_id
      left join deleted_users deleted on deleted.user_id = events.actor_id
    )`;
}

function parseCursor(isId: (id: unknown) => id is string, cursor?: string): [string, Source, string] | undefined {
  if (!cursor || cursor.length > 160) return;
  try {
    const values: unknown = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (!Array.isArray(values) || values.length !== 3) return;
    const [when, source, id] = values;
    if (typeof when !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(when)) return;
    const milliseconds = Date.parse(when);
    if (Number.isFinite(milliseconds) && new Date(milliseconds).toISOString().slice(0, 23) === when.slice(0, 23)
        && SOURCES.includes(source) && isId(id)) return [when, source, id];
  } catch {
    return;
  }
}

export async function listAdminAudit(session: Session, filters: AuditFilters): Promise<{ items: AuditRow[]; nextCursor: string | null; total: number }> {
  const projection = await auditProjection(session);
  const { isDate, isId } = await import("../content/programs");
  const predicates: SQL[] = [sql`true`];
  const { from, to, actor, action, record } = filters;
  if (isDate(from)) predicates.push(sql`timestamp >= (${from}::date::timestamp at time zone 'America/Lima')`);
  if (isDate(to)) predicates.push(sql`timestamp < ((${to}::date + 1)::timestamp at time zone 'America/Lima')`);
  if (actor) predicates.push(sql`actor_id = ${actor}`);
  if (action) predicates.push(sql`action = ${action}`);
  if (record?.trim()) predicates.push(sql`strpos(lower(record), lower(${record.trim()})) > 0`);
  const cursor = parseCursor(isId, filters.cursor);
  const limit = 50;
  const result = await getDb().execute<Projected & { total: number }>(sql`
    ${projection}, filtered as (select * from visible where ${sql.join(predicates, sql` and `)}),
    page as (
      select * from filtered
      ${cursor ? sql`where (timestamp, source, id) < (${cursor[0]}::timestamptz, ${cursor[1]}, ${cursor[2]}::uuid)` : sql``}
      order by timestamp desc, source desc, id desc limit ${limit + 1}
    )
    select counts.total, page.source, page.id, page.actor, page.action, page.record, page.detail, page.summary,
      to_char(page.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as timestamp
    from (select count(*)::int as total from filtered) counts left join page on true
    order by page.timestamp desc, page.source desc, page.id desc`);
  const rows: Array<Projected & { total: number }> = result.rows;
  const page = rows.filter((row) => row.id).slice(0, limit);
  const items = page.map((row) => ({
    key: `${row.source}:${row.id}`, timestamp: row.timestamp, actor: row.actor, action: row.action,
    record: row.record, summary: row.detail ?? (row.summary?.fields ?? [])
      .filter((field) => Object.hasOwn(FIELD_LABELS, field)).map((field) => FIELD_LABELS[field]).join(", "),
  }));
  const last = page.at(-1);
  const nextCursor = rows.length > limit && last
    ? Buffer.from(JSON.stringify([last.timestamp, last.source, last.id])).toString("base64url")
    : null;
  return { items, nextCursor, total: rows[0].total };
}

export async function listAdminAuditOptions(session: Session): Promise<{
  actors: { value: string; label: string }[];
  actions: string[];
}> {
  const projection = await auditProjection(session);
  const { rows: [options] } = await getDb().execute<{
    actors: { value: string; label: string }[];
    actions: string[];
  }>(sql`
    ${projection}
    select coalesce((
      select jsonb_agg(jsonb_build_object('value', actor_id, 'label', actor) order by actor, actor_id)
      from (select distinct actor_id, actor from visible) actors
    ), '[]'::jsonb) as actors,
    coalesce((select array_agg(distinct action order by action) from visible), '{}'::text[]) as actions`);
  return options;
}
