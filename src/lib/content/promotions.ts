import { TransactionRollbackError, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { departures, promotions } from "../../db/schema";
import { type ContentError, VALIDATION, isId } from "./programs";
import { addDays } from "./time";

// Server-only. Spec 002 R14 (RF-69). Callers check permissions first. Visibility is isPromotionActive (rules.ts).

const CONFLICT: ContentError = { error: "conflict" };

export type PromotionInput = Pick<typeof promotions.$inferInsert, "label" | "color" | "startsOn" | "endsOn">;

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;

/** All 4 fields, no others: label not blank, color `#RRGGBB`, existing dates with startsOn <= endsOn (same checks as the table). */
export function parsePromotionInput(raw: unknown): PromotionInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { label, color, startsOn, endsOn, ...rest } = raw as Record<string, unknown>;
  if (Object.keys(rest).length > 0 || typeof label !== "string" || !label.trim()) return null;
  if (typeof color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(color)) return null;
  if (!isDate(startsOn) || !isDate(endsOn) || startsOn > endsOn) return null;
  return { label: label.trim(), color, startsOn, endsOn };
}

/** Ids for a batch: a non-empty array of uuids, duplicates removed. */
export function parseIds(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || !raw.every(isId)) return null;
  return [...new Set(raw.map((id: string) => id.toLowerCase()))];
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
// any missing departure: conflict, nothing changes. Version bump (ADR-005) so an open editor sees the change.
export function assignPromotion(departureIds: string[], promotionId: string | null, actor: string) {
  return getDb().transaction(async (tx) => {
    if (promotionId !== null) {
      const [promotion] = await tx.select({ id: promotions.id }).from(promotions).where(eq(promotions.id, promotionId)).for("share");
      if (!promotion) return VALIDATION;
    }
    const set = { promotionId, updatedBy: actor, version: sql`${departures.version} + 1` };
    const updated = await tx.update(departures).set(set).where(inArray(departures.id, departureIds)).returning({ id: departures.id, version: departures.version });
    if (updated.length !== departureIds.length) tx.rollback();
    return { departures: updated };
  }).catch((error: unknown) => {
    if (error instanceof TransactionRollbackError) return CONFLICT;
    throw error;
  });
}
