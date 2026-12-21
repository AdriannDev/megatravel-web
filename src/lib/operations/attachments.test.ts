import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { departureOperations, departures, operationAttachments, operationAudit, programs, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import type { Role } from "../auth/session";
import { listAttachments, uploadAttachment } from "./attachments";
import { createBooking } from "./bookings";
import { addDeadline } from "./deadlines";
import { addNote } from "./notes";
import { addMovement } from "./quota";

registerTestSchema();

const validateSession = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "attachment-session" }) }) }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock(import("../auth/session"), async (original) => ({ ...await original(), validateSessionToken: validateSession }));

const send = vi.spyOn(S3Client.prototype, "send");
const settings = {
  R2_ENDPOINT: "https://account.r2.cloudflarestorage.com",
  R2_BUCKET: "public-media-test",
  R2_ACCESS_KEY_ID: "public-key",
  R2_SECRET_ACCESS_KEY: "public-secret",
  R2_PUBLIC_BASE_URL: "https://media.example.test",
  R2_PRIVATE_BUCKET: "private-attachments-test",
  R2_PRIVATE_ACCESS_KEY_ID: "private-key",
  R2_PRIVATE_SECRET_ACCESS_KEY: "private-secret",
};
const missingId = "0f8fad5b-d9cb-469f-a165-70867728950e";
let actor: string;
let programId: string;
let png: File;

function signIn(role: Role) {
  validateSession.mockResolvedValue({ userId: actor, role });
}

async function imageFile(format: "jpeg" | "png" | "webp" | "avif", width = 80, height = 1600) {
  const bytes = await sharp({ create: { width, height, channels: 3, background: "#ce4671" } }).toFormat(format).toBuffer();
  return new File([Uint8Array.from(bytes)], `document.${format}`, { type: `image/${format}` });
}

async function createDeparture() {
  const db = getDb();
  const [row] = await db.insert(departures).values({ programId, date: "2099-08-01", quota: 10, quotaVisible: true, priceDouble: "1000" }).returning();
  await db.insert(departureOperations).values({ departureId: row.id, type: "bloqueo", opState: "abierta", initialQuota: 10 });
  return row.id;
}

beforeAll(async () => {
  const db = getDb();
  const passwordHash = `$argon2id$v=19$m=19456,t=2,p=1$${"Q".repeat(21)}A$${"Q".repeat(42)}A`;
  [{ id: actor }] = await db.insert(users).values({ role: "reservas", email: "attachments@example.test", passwordHash }).returning();
  [{ id: programId }] = await db.insert(programs).values({ mtpeCode: 16004, title: "Adjuntos", days: 5, nights: 4 }).returning();
  png = await imageFile("png");
});

beforeEach(() => {
  for (const [key, value] of Object.entries(settings)) vi.stubEnv(key, value);
  signIn("reservas");
  send.mockReset().mockResolvedValue({} as never);
});

test("R7: rejects unsupported and corrupt bytes even with a supported declared type", async () => {
  const avif = await imageFile("avif");
  for (const bytes of [await avif.arrayBuffer(), Uint8Array.of(0xff, 0xd8, 0xff, 0x00)]) {
    const file = new File([bytes], "document.jpg", { type: "image/jpeg" });
    await expect(uploadAttachment({ departureId: missingId, file })).resolves.toEqual({ error: "validation" });
  }
  expect(send).not.toHaveBeenCalled();
});

test("R7: rejects files over 5 MiB before uploading", async () => {
  const file = new File([png, new Uint8Array(5 * 1024 * 1024 + 1 - png.size)], png.name, { type: png.type });
  await expect(uploadAttachment({ departureId: missingId, file })).resolves.toEqual({ error: "validation" });
  expect(send).not.toHaveBeenCalled();
});

test.each(["jpeg", "png", "webp"] as const)("R7: stores %s as resized JPEG in the private bucket", async (format) => {
  const departureId = await createDeparture();
  const file = format === "png" ? png : await imageFile(format);
  const result = await uploadAttachment({ departureId, file });
  expect(send).toHaveBeenCalledTimes(1);
  const [command] = send.mock.calls[0];
  expect(command).toBeInstanceOf(PutObjectCommand);
  const { input } = command as unknown as PutObjectCommand;
  expect(input).toMatchObject({ Bucket: "private-attachments-test", ContentType: "image/jpeg", CacheControl: "private, no-store" });
  expect(input.Key).toMatch(new RegExp(`^operations/${departureId}/[a-f0-9-]{36}\\.jpg$`));
  const encoded = input.Body as Buffer;
  expect(await sharp(encoded).metadata()).toMatchObject({ format: "jpeg", width: 64, height: 1280 });
  const expected = await sharp(Buffer.from(await file.arrayBuffer())).resize(64, 1280).jpeg({ quality: 83 }).toBuffer();
  expect(encoded.equals(expected)).toBe(true);
  expect(result).toMatchObject({
    attachment: { departureId, storageKey: input.Key, name: file.name, mime: "image/jpeg", width: 64, height: 1280, bytes: encoded.length },
  });
});

test("R7: signs a private GET for an authorized reader for at most 300 seconds", async () => {
  const departureId = await createDeparture();
  const storageKey = `operations/${departureId}/${missingId}.jpg`;
  const [attachment] = await getDb().insert(operationAttachments).values({
    departureId, storageKey, name: "voucher.jpg", mime: "image/jpeg", bytes: 225, width: 32, height: 32,
  }).returning();
  signIn("ventas");
  const result = await listAttachments(departureId);
  expect(result).toHaveProperty("attachments");
  if (!("attachments" in result)) throw new Error(`Unexpected result ${result.error}`);
  expect(result.attachments).toMatchObject([{ id: attachment.id, name: attachment.name }]);
  const url = new URL(result.attachments[0].url);
  expect(url.origin).toBe(settings.R2_ENDPOINT);
  expect(url.pathname).toBe(`/private-attachments-test/${storageKey}`);
  expect(url.searchParams.get("X-Amz-Credential")).toMatch(/^private-key\//);
  expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  const expires = Number(url.searchParams.get("X-Amz-Expires"));
  expect(expires).toBeGreaterThan(0);
  expect(expires).toBeLessThanOrEqual(300);
  expect(send).not.toHaveBeenCalled();
});

test("R7: Marketing cannot list attachments", async () => {
  signIn("marketing");
  await expect(listAttachments(await createDeparture())).resolves.toEqual({ error: "forbidden" });
});

test.each(["ventas", "producto", "marketing"] as const)("R7: %s cannot upload attachments", async (role) => {
  signIn(role);
  const departureId = await createDeparture();
  await expect(uploadAttachment({ departureId, file: png })).resolves.toEqual({ error: "forbidden" });
  expect(send).not.toHaveBeenCalled();
});

test("concurrent attachment uploads each record an alta", async () => {
  const departureId = await createDeparture();
  const input = { departureId, file: png };
  const results = await Promise.all([uploadAttachment(input), uploadAttachment(input)]);
  expect(send).toHaveBeenCalledTimes(2);
  const attachments = await getDb().select().from(operationAttachments).where(eq(operationAttachments.departureId, departureId));
  expect(attachments).toHaveLength(2);
  for (const stored of attachments) {
    expect(results).toContainEqual({ attachment: stored });
    const audit = await getDb().select().from(operationAudit).where(eq(operationAudit.entityId, stored.id));
    expect(audit).toMatchObject([{ entity: "attachment", action: "alta", actor, before: null, after: { storageKey: stored.storageKey } }]);
  }
});

test("R1/R7: a booking, note, attachment, deadline and movement can all commit on one departure", async () => {
  const departureId = await createDeparture();
  signIn("administrador");
  const target = { departureId };
  const results = await Promise.all([
    createBooking({
      ...target, agency: "Agencia", advisor: "Pilar", externalId: "0001",
      passengers: [{ name: "Ana", documents: [{ type: "dni", number: "01234567", status: "ok" }] }],
    }),
    addNote({ ...target, body: "Documentos revisados" }),
    uploadAttachment({ ...target, file: png }),
    addDeadline({ ...target, label: "Confirmación", dueOn: "2099-07-01" }),
    addMovement({ ...target, kind: "ampliacion", delta: 2, reason: "Más lugares" }),
  ]);
  expect(results).toMatchObject([
    { booking: { departureId }, passengers: [{ name: "Ana" }] },
    { note: { body: "Documentos revisados" } },
    { attachment: { departureId } },
    { deadline: { label: "Confirmación" } },
    { movement: { delta: 2 } },
  ]);
  const db = getDb();
  const [departure] = await db.select().from(departures).where(eq(departures.id, departureId));
  expect(departure).toMatchObject({ quota: 11, version: 3 });
  const audit = (await db.select().from(operationAudit)).filter(({ after }) =>
    after && typeof after === "object" && "departureId" in after && after.departureId === departureId);
  expect(audit.map(({ entity, action, actor: author }) => ({ entity, action, author }))).toEqual(
    expect.arrayContaining(["booking", "note", "attachment", "deadline", "movement"].map((entity) =>
      ({ entity, action: "alta", author: actor }))),
  );
});

test("a failed PUT rolls back the attachment, version and audit", async () => {
  const departureId = await createDeparture();
  send.mockRejectedValueOnce(new Error("R2 unavailable"));
  await expect(uploadAttachment({ departureId, file: png })).rejects.toThrow("R2 unavailable");
  const [put, cleanup] = send.mock.calls.map(([command]) => command as unknown as PutObjectCommand | DeleteObjectCommand);
  expect(cleanup).toBeInstanceOf(DeleteObjectCommand);
  expect(cleanup.input).toEqual({ Bucket: "private-attachments-test", Key: put.input.Key });
  const db = getDb();
  await expect(db.select().from(operationAttachments).where(eq(operationAttachments.departureId, departureId))).resolves.toEqual([]);
  const [operation] = await db.select().from(departureOperations).where(eq(departureOperations.departureId, departureId));
  expect(operation.version).toBe(1);
  const audit = await db.select().from(operationAudit);
  expect(audit).not.toContainEqual(expect.objectContaining({ after: expect.objectContaining({ departureId }) }));
});

test.each(["R2_PRIVATE_BUCKET", "R2_PRIVATE_ACCESS_KEY_ID", "R2_PRIVATE_SECRET_ACCESS_KEY"])(
  "R7: missing %s reports the private configuration error even when public R2 is configured",
  async (name) => {
    vi.stubEnv(name, undefined);
    await expect(uploadAttachment({ departureId: missingId, file: png })).rejects.toThrow(`${name} is not configured`);
    await expect(listAttachments(missingId)).rejects.toThrow(`${name} is not configured`);
    expect(send).not.toHaveBeenCalled();
  },
);
