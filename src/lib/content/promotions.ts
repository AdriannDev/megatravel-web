import { TransactionRollbackError, and, eq, or, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departures, promotions } from "../../db/schema";
import { type ContentError, VALIDATION, isId, isVersion } from "./programs";
import { isReservedPromotion } from "./public-catalog-params";
import { addDays } from "./time";

// Server-only. Spec 002 R14 (RF-69). Callers check permissions first. Visibility is isPromotionActive (rules.ts).

const CONFLICT: ContentError = { error: "conflict" };

export type PromotionInput = Pick<typeof promotions.$inferInsert, "label" | "color" | "startsOn" | "endsOn">;

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;

/**
 * All 4 fields, no others: label not blank nor a reserved `promocion` value ("nuevo", "activas", 013 api.md §2), color
 * `#RRGGBB`, existing dates with startsOn <= endsOn (same checks as the table).
 */
export function parsePromotionInput(raw: unknown): PromotionInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { label, color, startsOn, endsOn, ...rest } = raw as Record<string, unknown>;
  if (Object.keys(rest).length > 0 || typeof label !== "string" || !label.trim()) return null;
  if (isReservedPromotion(label)) return null;
  if (typeof color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(color)) return null;
  if (!isDate(startsOn) || !isDate(endsOn) || startsOn > endsOn) return null;
  return { label: label.trim(), color, startsOn, endsOn };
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

/** Creates the promotion when `id` is null, else replaces its fields; an id that no longer exists is a conflict. */
export async function upsertPromotion(id: string | null, input: PromotionInput, actor: string) {
  const values = { ...input, createdBy: actor, updatedBy: actor };
  if (id === null) return (await getDb().insert(promotions).values(values).returning({ id: promotions.id }))[0];
  const set = { ...input, updatedBy: actor };
  const [updated] = await getDb().update(promotions).set(set).where(eq(promotions.id, id)).returning({ id: promotions.id });
  return updated ?? CONFLICT;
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
    return { departures: updated };
  }).catch((error: unknown) => {
    if (error instanceof TransactionRollbackError) return CONFLICT;
    throw error;
  });
}
