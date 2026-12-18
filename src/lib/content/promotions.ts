import { TransactionRollbackError, and, asc, desc, eq, or, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departures, promotionDesign, promotionStyle, promotions } from "../../db/schema";
import { recordCmsAudit, recordCmsAudits } from "../admin/audit";
import { type ContentError, VALIDATION, isDate, isId, isVersion } from "./programs";
import { isReservedPromotion } from "./public-catalog-params";

// Server-only. Spec 002 R14 (RF-69) and spec 013 R2. Callers check permissions first. Visibility is isPromotionActive (rules.ts).

const CONFLICT: ContentError = { error: "conflict" };

export type PromotionInput = Pick<typeof promotions.$inferInsert, "name" | "label" | "color" | "startsOn" | "endsOn" | "design"> & {
  style?: Exclude<(typeof promotionStyle.enumValues)[number], "cinta">;
};

/**
 * Requires name, label and color, with optional dates, corner style and label design.
 * An omitted design keeps the current value on edit and uses the DB default on create.
 * Rejects extra fields, blank or reserved labels ("nuevo", "activas", 013 api.md §2), invalid colors and invalid date ranges.
 */
export function parsePromotionInput(raw: unknown): PromotionInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { name, label, color, startsOn = null, endsOn = null, style = "estandar", design, ...rest } = raw as Record<string, unknown>;
  if (Object.keys(rest).length > 0 || typeof name !== "string" || !name.trim() || typeof label !== "string" || !label.trim()) return null;
  if (isReservedPromotion(label)) return null;
  if (typeof color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(color)) return null;
  if (startsOn !== null && !isDate(startsOn)) return null;
  if (endsOn !== null && !isDate(endsOn)) return null;
  if (startsOn !== null && endsOn !== null && startsOn > endsOn) return null;
  const knownStyle = promotionStyle.enumValues.find((value) => value === style);
  const knownDesign = promotionDesign.enumValues.find((value) => value === design);
  if (!knownStyle || knownStyle === "cinta" || (design !== undefined && !knownDesign)) return null;
  return {
    name: name.trim(), label: label.trim(), color, startsOn, endsOn, style: knownStyle,
    ...(knownDesign === undefined ? {} : { design: knownDesign }),
  };
}

export type Target = { id: string; version: number };

/** A batch: a non-empty array of `{ id, version }` (the version the editor saw, ADR-005); repeated ids are rejected. */
export function parseTargets(raw: unknown): Target[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const targets = raw.map((item: unknown) => (typeof item === "object" && item !== null ? (item as Record<string, unknown>) : {}));
  if (!targets.every(({ id, version }) => isId(id) && isVersion(version))) return null;
  const valid = targets.map(({ id, version }) => ({ id: (id as string).toLowerCase(), version: version as number }));
  return new Set(valid.map(({ id }) => id)).size === valid.length ? valid : null;
}

/** Creates the promotion (version 1) when `id` is null; else replaces its fields if `version` is current (ADR-005)
 * and bumps it. A missing id or a stale version is a conflict and nothing changes. */
export function upsertPromotion(id: string | null, input: PromotionInput, version: number | null, actor: string) {
  const result = { id: promotions.id, version: promotions.version };
  return getDb().transaction(async (tx) => {
    const [updated] = id === null
      ? await tx.insert(promotions).values({ ...input, createdBy: actor, updatedBy: actor }).returning(result)
      : await tx.update(promotions).set({ ...input, updatedBy: actor, version: sql`${promotions.version} + 1` })
        .where(and(eq(promotions.id, id), eq(promotions.version, version ?? 0))).returning(result);
    if (!updated) return CONFLICT;
    await recordCmsAudit(tx, { entity: "promotion", entityId: updated.id, actor, action: id === null ? "alta" : "cambio",
      record: input.name, summary: { fields: Object.keys(input) } });
    return updated;
  });
}

/** Spec 013 R2: every promotion for /admin/promociones, latest start first. */
export function listPromotions() {
  const db = getDb();
  return db
    .select({
      id: promotions.id, name: promotions.name, label: promotions.label, color: promotions.color, style: promotions.style, startsOn: promotions.startsOn,
      endsOn: promotions.endsOn, design: promotions.design, version: promotions.version, updatedAt: promotions.updatedAt,
      linkedDepartures: db.$count(departures, eq(departures.promotionId, promotions.id)),
    })
    .from(promotions)
    .orderBy(desc(promotions.startsOn), asc(promotions.label));
}

// R14: sets (null removes) the promotion of 1+ departures in one transaction, all or nothing. Missing promotion: validation;
// any departure missing or with a version other than the one given (ADR-005): conflict, nothing changes. Bumps the version.
export function assignPromotion(targets: Target[], promotionId: string | null, actor: string) {
  return getDb().transaction(async (tx) => {
    if (promotionId !== null) {
      const [promotion] = await tx.select({ id: promotions.id }).from(promotions).where(eq(promotions.id, promotionId)).for("share");
      if (!promotion) return VALIDATION;
    }
    const set = { promotionId, updatedBy: actor, version: sql`${departures.version} + 1` };
    const current = or(...targets.map(({ id, version }) => and(eq(departures.id, id), eq(departures.version, version))));
    const updated = await tx.update(departures).set(set).where(current).returning({ id: departures.id, version: departures.version });
    if (updated.length !== targets.length) tx.rollback();
    await recordCmsAudits(tx, updated.map(({ id: entityId }) => ({
      entity: "departure", entityId, actor, action: "cambio", summary: { fields: ["promotionId"] },
    })));
    return { departures: updated };
  }).catch((error: unknown) => {
    if (error instanceof TransactionRollbackError) return CONFLICT;
    throw error;
  });
}
