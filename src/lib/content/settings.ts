import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { settings } from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import { ForbiddenError } from "../auth/dal";
import { safeHttpsUrl } from "./format";
import { assertCan } from "./permissions";
import { CONFLICT, isVersion, textList, VALIDATION } from "./programs";

const NOTES = ["defaultConditions", "defaultHotelNotes", "defaultRateNotes", "defaultSupplementNotes"] as const;

type SettingsInput = Partial<Pick<typeof settings.$inferSelect,
  (typeof NOTES)[number] | "contactLabel" | "legalNotice" | "generalTermsUrl" | "whatsapp">>;

export async function getContentSettings() {
  const [row] = await getDb().select().from(settings).where(eq(settings.id, 1));
  if (!row) throw new Error("getContentSettings: settings row is missing");
  return row;
}

/** RF-27 and RF-60: only Administrador can edit the agency-wide defaults. */
export async function updateContentSettings(raw: unknown) {
  const session = await assertCan("settings.write").catch((error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });
  if (!session) return { error: "forbidden" } as const;
  if (raw === null || typeof raw !== "object" || Array.isArray(raw) || !("version" in raw) || !isVersion(raw.version)) return VALIDATION;

  const { version } = raw;
  const input: SettingsInput = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key === "version") continue;
    const note = NOTES.find((field) => field === key);
    if (note) {
      const lines = textList(value);
      if (!lines) return VALIDATION;
      input[note] = lines;
    } else if (key === "contactLabel" && (value === null || typeof value === "string")) {
      input.contactLabel = value?.trim() || null;
    } else if (key === "legalNotice" && typeof value === "string") {
      input.legalNotice = value.trim();
    } else if (key === "generalTermsUrl" && (value === null || typeof value === "string")) {
      const url = value?.trim();
      input.generalTermsUrl = safeHttpsUrl(url);
      if (url && !input.generalTermsUrl) return VALIDATION;
    } else if (key === "whatsapp" && typeof value === "string") {
      const phone = value.trim();
      const digits = phone.replace(/[+ ().-]/g, "");
      if (phone && (!/^\+?[\d ().-]+$/.test(phone) || !/^[1-9]\d{6,14}$/.test(digits))) return VALIDATION;
      input.whatsapp = digits;
    } else return VALIDATION;
  }
  const fields = Object.keys(input);
  if (!fields.length) return VALIDATION;
  return getDb().transaction(async (tx) => {
    const [row] = await tx.update(settings).set({ ...input, updatedBy: session.userId, version: sql`${settings.version} + 1` })
      .where(and(eq(settings.id, 1), eq(settings.version, version))).returning();
    if (!row) return CONFLICT;
    await recordCmsAudit(tx, { entity: "settings", entityId: "1", actor: session.userId,
      action: "cambio", record: "Configuración global", summary: { fields } });
    return row;
  });
}
