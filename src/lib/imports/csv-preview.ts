import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { CsvDataset } from "./csv";

const PREVIEW_TTL_MS = 15 * 60 * 1000;
// The CMS runs in one process. A restart expires any outstanding previews.
const PREVIEW_SIGNING_KEY = randomBytes(32);
type PreviewScope = { dataset: CsvDataset; actor: string; file: Uint8Array };

const fileHash = (file: Uint8Array) => createHash("sha256").update(file).digest("hex");
const signature = (sessionToken: string, dataset: CsvDataset, payload: string) =>
  createHmac("sha256", PREVIEW_SIGNING_KEY).update(dataset === "programs" ? "cms:csv-preview:programs:v2\0" : "cms:csv-preview:v1\0")
    .update(sessionToken).update("\0").update(payload).digest("base64url");

export function signCsvPreview(sessionToken: string, scope: PreviewScope, fingerprint: string, now = Date.now()): string {
  const { dataset, actor, file } = scope;
  const payload = Buffer.from(JSON.stringify({ dataset, actor, file: fileHash(file), fingerprint, expires: now + PREVIEW_TTL_MS })).toString("base64url");
  return payload + "." + signature(sessionToken, dataset, payload);
}

export function verifyCsvPreview(sessionToken: string, scope: PreviewScope, proof: string, now = Date.now()): string | null {
  const match = /^([A-Za-z0-9_-]{1,1024})\.([A-Za-z0-9_-]{43})$/.exec(proof);
  if (!match) return null;
  const [, payload, signed] = match;
  if (!timingSafeEqual(Buffer.from(signed), Buffer.from(signature(sessionToken, scope.dataset, payload)))) return null;
  const { dataset, actor, file, fingerprint, expires } = JSON.parse(Buffer.from(payload, "base64url").toString());
  return dataset === scope.dataset && actor === scope.actor && file === fileHash(scope.file)
    && typeof fingerprint === "string" && /^[a-f0-9]{64}$/.test(fingerprint) && Number.isSafeInteger(expires) && expires > now
    ? fingerprint : null;
}
