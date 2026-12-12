import { eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { settings } from "../../db/schema";
import { ForbiddenError } from "../auth/dal";
import { safeHttpsUrl } from "./format";
import { assertCan } from "./permissions";
import { textList, VALIDATION } from "./programs";

const NOTES = ["defaultConditions", "defaultHotelNotes", "defaultRateNotes", "defaultSupplementNotes"] as const;

type SettingsInput = Partial<Pick<typeof settings.$inferSelect, (typeof NOTES)[number] | "contactLabel" | "legalNotice" | "generalTermsUrl">>;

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
  if (raw === null || typeof raw !== "object" || Array.isArray(raw) || !Object.keys(raw).length) return VALIDATION;

  const input: SettingsInput = {};
  for (const [key, value] of Object.entries(raw)) {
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
    } else return VALIDATION;
  }
  const [row] = await getDb().update(settings).set({ ...input, updatedBy: session.userId }).where(eq(settings.id, 1)).returning();
  if (!row) throw new Error("updateContentSettings: settings row is missing");
  return row;
}
