import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { desc, eq } from "drizzle-orm";
import sharp from "sharp";
import { getDb } from "../../db/client";
import { departureOperations, operationAttachments } from "../../db/schema";
import { isId, VALIDATION } from "../content/programs";
import { boundedR2, createR2Connection } from "../media/storage";
import { sniffImage } from "../media/validate";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, recordAudit, requiredText, validTarget, versionedBy } from "./audit";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1280;
const JPEG = "image/jpeg";
const URL_TTL_SECONDS = 300;

function privateStorage() {
  return createR2Connection({
    bucket: "R2_PRIVATE_BUCKET",
    accessKeyId: "R2_PRIVATE_ACCESS_KEY_ID",
    secretAccessKey: "R2_PRIVATE_SECRET_ACCESS_KEY",
  });
}

async function encodeAttachment(file: File) {
  const input = Buffer.from(await file.arrayBuffer());
  const type = sniffImage(input);
  if (type !== JPEG && type !== "image/png" && type !== "image/webp") return null;

  try {
    return await sharp(input).autoOrient()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 83 }).toBuffer({ resolveWithObject: true });
  } catch {
    return null;
  }
}

export async function uploadAttachment({ departureId, version, file }: { departureId: string; version: number; file: File }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  if (!validTarget(departureId, version) || !(file instanceof File) || !requiredText(file.name) || file.size > MAX_BYTES) return VALIDATION;

  const image = await encodeAttachment(file);
  if (!image) return VALIDATION;

  const db = getDb();
  const { client, bucket } = privateStorage();
  const id = randomUUID();
  const storageKey = `operations/${departureId}/${id}.jpg`;
  const object = { Bucket: bucket, Key: storageKey };
  let uploadStarted = false;

  try {
    return await db.transaction(async (tx) => {
      const locked = await lockOperation(tx, departureId);
      if (!locked || locked.operation.version !== version) return CONFLICT;

      const [attachment] = await tx.insert(operationAttachments).values({
        id, departureId, storageKey, name: file.name.trim(), mime: JPEG, bytes: image.data.byteLength,
        width: image.info.width, height: image.info.height, createdBy: actor, updatedBy: actor,
      }).returning();
      await tx.update(departureOperations).set(versionedBy(actor, version)).where(eq(departureOperations.departureId, departureId));
      await recordAudit(tx, { entity: "attachment", entityId: id, action: "alta", actor, before: null, after: attachment });

      uploadStarted = true;
      await boundedR2((abortSignal) => client.send(new PutObjectCommand({
        ...object, Body: image.data, ContentType: JPEG, ContentLength: image.data.byteLength, CacheControl: "private, no-store",
      }), { abortSignal }));
      return { attachment, operationVersion: version + 1 };
    });
  } catch (error) {
    if (uploadStarted) {
      try {
        // Wait for a transaction whose COMMIT response may have been lost before checking its row.
        const [saved] = await db.transaction(async (tx) => {
          await lockOperation(tx, departureId);
          return tx.select({ id: operationAttachments.id }).from(operationAttachments).where(eq(operationAttachments.id, id));
        });
        if (!saved) await boundedR2((abortSignal) => client.send(new DeleteObjectCommand(object), { abortSignal }));
      } catch {
        console.error("operations_attachment_cleanup_failed", { storageKey });
      }
    }
    throw error;
  } finally {
    client.destroy();
  }
}

export async function listAttachments(departureId: string) {
  if (!await operationActor("bookings.view")) return FORBIDDEN;
  if (!isId(departureId)) return VALIDATION;

  const { client, bucket } = privateStorage();
  try {
    const rows = await getDb().select().from(operationAttachments).where(eq(operationAttachments.departureId, departureId))
      .orderBy(desc(operationAttachments.createdAt), operationAttachments.id);
    const attachments = await Promise.all(rows.map(async (attachment) => ({
      ...attachment,
      url: await getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: attachment.storageKey }), { expiresIn: URL_TTL_SECONDS }),
    })));
    return { attachments };
  } finally {
    client.destroy();
  }
}
