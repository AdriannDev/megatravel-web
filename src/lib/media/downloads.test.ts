import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { cmsAuditEvents, departures, programListItems, programs, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { clearDownload, getProgramDownloads, getPublicProgramDownloads, setDownloadLink, setProgramDownloadAuto, uploadProgramDownload } from "./downloads";
import { deleteMediaObject, putMediaObject } from "./storage";

vi.mock(import("./storage"), async (load) => ({ ...await load(), deleteMediaObject: vi.fn(), putMediaObject: vi.fn() }));
registerTestSchema();
const db = () => getDb();
let actor: string;
let programId: string;
const pdf = Buffer.from("%PDF-1.7\n");

test("006 B2: Auto CMS is stored independently and a competing conditions upload is compensated", async () => {
  await db().update(programs).set({ state: "borrador" }).where(eq(programs.id, programId));
  await db().insert(programListItems).values({ programId, kind: "condicion", body: "Pago anticipado", position: 0 });
  const url = "https://example.com/pdf";
  await setDownloadLink({ programId, version: 1, kind: "pdf", url }, actor);
  expect(await setProgramDownloadAuto({ programId, version: 2, kind: "social" }, actor)).toEqual({ error: "validation" });
  expect(await setProgramDownloadAuto({ programId, version: 2, kind: "word" }, actor)).toMatchObject({ version: 3, kind: "word", mode: "auto" });
  expect(await getProgramDownloads(programId, { resolveAvailability: true })).toMatchObject({
    word: { mode: "auto", available: false, url: null }, pdf: { mode: "link", url },
  });

  const file = new File([pdf], "condiciones.pdf");
  const [first, second] = await Promise.all([
    uploadProgramDownload({ programId, version: 3, kind: "conditions", file }, actor),
    uploadProgramDownload({ programId, version: 3, kind: "conditions", file }, actor),
  ]);
  expect([first, second]).toContainEqual({ error: "conflict" });
  const saved = "error" in first ? second : first;
  if ("error" in saved) throw new Error(saved.error);
  expect(saved).toMatchObject({ version: 4, kind: "conditions", mode: "upload" });
  expect(deleteMediaObject).toHaveBeenCalledTimes(1);
  expect(deleteMediaObject).not.toHaveBeenCalledWith(new URL(saved.url).pathname.slice(1), expect.anything());
  expect(await clearDownload({ programId, version: 4, kind: "conditions" }, actor)).toEqual({ version: 5 });
  expect(deleteMediaObject).toHaveBeenLastCalledWith(new URL(saved.url).pathname.slice(1), expect.any(AbortSignal));
  expect((await getProgramDownloads(programId, { resolveAvailability: true })).conditions)
    .toMatchObject({ mode: "auto", available: false, unavailableReason: "not_public" });
  const events = await db().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, programId));
  expect(events).toHaveLength(4);
  expect(events.map(({ action, summary }) => [action, summary])).toEqual(expect.arrayContaining([
    ["alta", { fields: ["pdf"] }], ["alta", { fields: ["word"] }],
    ["alta", { fields: ["conditions"] }], ["baja", { fields: ["conditions"] }],
  ]));
});

beforeAll(async () => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "develop");
  const passwordHash = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
  [{ id: actor }] = await db().insert(users).values({ email: "download@media.test", passwordHash, role: "marketing" }).returning();
});

beforeEach(async () => {
  vi.resetAllMocks();
  await db().delete(programs);
  [{ id: programId }] = await db().insert(programs).values({ mtpeCode: 22002, title: "Costa", days: 4, nights: 3,
    state: "publicado", useGlobalConditions: false, legalNotice: "" }).returning();
  await db().insert(departures).values({ programId, date: "2099-01-01", priceDouble: "500", quota: 1, quotaVisible: true, state: "publicado" });
});

function zip(path: string) {
  const name = Buffer.from(path);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(local.length + name.length, 16);
  return Buffer.concat([local, name, central, name, end]);
}

test.each([
  ["pdf", Buffer.from("MZ executable"), "viaje.pdf"],
  ["word", Buffer.from("d0cf11e0a1b11ae1", "hex"), "viaje.doc"],
  ["word", zip("other.xml"), "viaje.docx"],
  ["word", zip("word/document.xml"), "viaje.doc"],
  ["social", pdf, "viaje.pdf"],
] as const)("010 D4/D15: rejects invalid content or upload kind %s (%j, %s)", async (kind, content, name) => {
  expect(await uploadProgramDownload({ programId, version: 1, kind, file: new File([content], name) }, actor)).toEqual({ error: "validation" });
  expect(putMediaObject).not.toHaveBeenCalled();
  expect(await getProgramDownloads(programId)).toEqual({});
});

test.each(["http://example.com/word", "javascript:alert(1)"])("010 B5: rejects link %s", async (url) => {
  expect(await setDownloadLink({ programId, version: 1, kind: "social", url }, actor)).toEqual({ error: "validation" });
  expect(await getPublicProgramDownloads(programId)).toEqual({});
});

test("010 B5: a PDF upload replaces its own file and keeps the social link", async () => {
  const url = "https://example.com/social";
  expect(await setDownloadLink({ programId, version: 1, kind: "social", url }, actor)).toMatchObject({ version: 2, kind: "social" });
  const file = new File([pdf], "viaje.pdf");
  const first = await uploadProgramDownload({ programId, version: 2, kind: "pdf", file }, actor);
  if ("error" in first) throw new Error(first.error);
  const previousKey = new URL(first.url).pathname.slice(1);
  expect(putMediaObject).toHaveBeenLastCalledWith(previousKey, expect.any(Uint8Array), "application/pdf", 'attachment; filename="viaje.pdf"');
  const second = await uploadProgramDownload({ programId, version: 3, kind: "pdf", file }, actor);
  if ("error" in second) throw new Error(second.error);
  expect(second).toMatchObject({ version: 4, kind: "pdf", mode: "upload" });
  expect(second.url).not.toBe(first.url);
  expect(deleteMediaObject).toHaveBeenCalledExactlyOnceWith(previousKey, expect.any(AbortSignal));
  expect(await getPublicProgramDownloads(programId)).toEqual({ pdfUrl: second.url, socialContentUrl: url });
});

test("010 B5: replacement, conflict and removal keep public links and R2 in sync", async () => {
  const word = zip("word/document.xml");
  const file = new File([word], 'Guía "Andes"\r\n.docx', { type: "application/octet-stream" });
  const initial = await uploadProgramDownload({ programId, version: 1, kind: "word", file }, actor);
  expect(initial).toMatchObject({ kind: "word", version: 2, mode: "upload", fileName: "Guia_Andes.docx", bytes: word.length });
  if ("error" in initial) throw new Error(initial.error);
  const previousKey = new URL(initial.url).pathname.slice(1);
  expect(previousKey).toMatch(new RegExp(`^develop/descargables/${programId}/[0-9a-f-]+\\.docx$`));
  expect(putMediaObject).toHaveBeenCalledWith(previousKey, expect.any(Uint8Array),
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 'attachment; filename="Guia_Andes.docx"');
  expect(await getPublicProgramDownloads(programId)).toEqual({ wordUrl: initial.url });

  const stale = await uploadProgramDownload({ programId, version: 1, kind: "word", file }, actor);
  expect(stale).toEqual({ error: "conflict" });
  expect(deleteMediaObject).not.toHaveBeenCalledWith(previousKey, expect.anything());
  expect(await getPublicProgramDownloads(programId)).toEqual({ wordUrl: initial.url });

  vi.mocked(deleteMediaObject).mockImplementationOnce(async () => {
    expect(await getPublicProgramDownloads(programId)).toEqual({ wordUrl: "https://example.com/nuevo" });
  });
  expect(await setDownloadLink({ programId, version: 2, kind: "word", url: "https://example.com/nuevo" }, actor)).toMatchObject({ version: 3 });
  expect(deleteMediaObject).toHaveBeenLastCalledWith(previousKey, expect.any(AbortSignal));
  expect(await clearDownload({ programId, version: 3, kind: "word" }, actor)).toEqual({ version: 4 });
  expect(await getPublicProgramDownloads(programId)).toEqual({});
  expect((await db().select().from(programs).where(eq(programs.id, programId)))[0]).toMatchObject({ version: 4, updatedBy: actor });
  const events = await db().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, programId));
  expect(events.map(({ action }) => action).sort()).toEqual(["alta", "baja", "cambio"]);
  for (const event of events) expect(event).toMatchObject({ entity: "program", record: "MTPE-22002", summary: { fields: ["word"] } });
});
