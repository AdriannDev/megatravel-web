import { sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { expect, test, vi } from "vitest";
import { updateContentSettingsAction } from "../../app/admin/catalogos/actions";
import { programQuoteUrl } from "../../components/programs/detail";
import { getDb } from "../../db/client";
import { settings, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { ForbiddenError, requireRole } from "../auth/dal";
import { getContentSettings } from "./settings";

vi.mock("../auth/dal", async (original) => ({ ...await original<typeof import("../auth/dal")>(), requireRole: vi.fn() }));
vi.mock("next/cache", async (original) => ({ ...await original<typeof import("next/cache")>(), updateTag: vi.fn() }));

registerTestSchema();

const hash = `$argon2id$v=19$m=19456,t=2,p=1$${"A".repeat(22)}$${"A".repeat(43)}`;

test("R8 saves only the CRM phone, keeps the program message and audits versioned edits", async () => {
  const whatsapp = "https://api.whatsapp.com/send?phone=10000000000&text=EJEMPLO";
  const db = getDb();
  const [actor] = await db.insert(users).values({ email: "r8@example.test", role: "administrador", passwordHash: hash }).returning();
  const { version } = await getContentSettings();
  vi.mocked(requireRole).mockRejectedValue(new ForbiddenError());
  expect(await updateContentSettingsAction({ version, whatsapp })).toEqual({ error: "forbidden" });
  expect(requireRole).toHaveBeenCalledWith("administrador");
  vi.mocked(requireRole).mockResolvedValue({ userId: actor.id, role: "administrador" });

  expect(await updateContentSettingsAction({ version, whatsapp })).toEqual({ version: version + 1 });
  const saved = await getContentSettings();
  expect(saved.whatsapp).toBe("10000000000");
  const quote = new URL(programQuoteUrl(saved.whatsapp, "Viaje de prueba", 10038, "2027-02-12")!);
  expect(quote.pathname).toBe("/10000000000");
  expect(quote.searchParams.get("text")).toBe("Hola, quiero cotizar Viaje de prueba (MTPE-10038) con salida el Vie 12 feb. 2027.");
  expect(await updateContentSettingsAction({ version, whatsapp: "" })).toEqual({ error: "conflict" });
  expect(await updateContentSettingsAction({ version: saved.version, whatsapp: "123456789" })).toEqual({ error: "whatsapp_country_code" });
  expect(await updateContentSettingsAction({ version: saved.version, whatsapp, generalTermsUrl: "http://example.test" })).toEqual({ error: "validation" });
  expect(updateTag).toHaveBeenCalledOnce();

  await db.update(settings).set({ whatsapp: "123456789" });
  expect(await updateContentSettingsAction({ version: saved.version, contactLabel: "Cotizar viaje" })).toEqual({ version: saved.version + 1 });
  const legacy = await getContentSettings();
  expect(legacy.whatsapp).toBe("123456789");
  expect(programQuoteUrl(legacy.whatsapp, "Viaje de prueba", 10038)).toBeNull();
  expect(await updateContentSettingsAction({ version: legacy.version, whatsapp: "" })).toEqual({ version: legacy.version + 1 });
  expect((await getContentSettings()).whatsapp).toBe("");
  expect(updateTag).toHaveBeenCalledTimes(3);
  const audits = await db.execute(sql`
    select summary from cms_audit_events where entity = 'settings' and actor = ${actor.id} order by summary::text
  `);
  expect(audits.rows).toEqual([
    { summary: { fields: ["contactLabel"] } },
    { summary: { fields: ["whatsapp"] } },
    { summary: { fields: ["whatsapp"] } },
  ]);
});
