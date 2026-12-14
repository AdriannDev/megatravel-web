import { createHmac } from "node:crypto";
import { expect, test } from "vitest";
import { signCsvPreview, verifyCsvPreview } from "./csv-preview";

const file = new Uint8Array([0xef, 0xbb, 0xbf, 0x31]);
const scope = { dataset: "departures", actor: "operator-1", file } as const;
const start = 1_000_000;
const reviewed = "a".repeat(64);

test("recovers the reviewed plan only for the exact file, operator, dataset and session", () => {
  const token = signCsvPreview("session-1", scope, reviewed, start);
  expect(verifyCsvPreview("session-1", scope, token, start + 1)).toBe(reviewed);
  for (const changed of [
    { ...scope, dataset: "programs" } as const,
    { ...scope, actor: "operator-2" },
    { ...scope, file: file.subarray(1) },
  ]) expect(verifyCsvPreview("session-1", changed, token, start + 1)).toBeNull();
  expect(verifyCsvPreview("session-2", scope, token, start + 1)).toBeNull();
});

test("rejects proofs at and after expiry", () => {
  const token = signCsvPreview("session-1", scope, reviewed, start);
  const expiry = start + 15 * 60 * 1000;
  expect(verifyCsvPreview("session-1", scope, token, expiry - 1)).toBe(reviewed);
  expect(verifyCsvPreview("session-1", scope, token, expiry)).toBeNull();
});

test("rejects changes to the signed fingerprint and to the signature", () => {
  const token = signCsvPreview("session-1", scope, reviewed, start);
  const [payload, signature] = token.split(".");
  const alteredPayload = Buffer.from(Buffer.from(payload, "base64url").toString().replace(reviewed, "b".repeat(64))).toString("base64url");
  const alteredSignature = (signature[0] === "a" ? "b" : "a") + signature.slice(1);
  expect(verifyCsvPreview("session-1", scope, alteredPayload + "." + signature, start)).toBeNull();
  expect(verifyCsvPreview("session-1", scope, payload + "." + alteredSignature, start)).toBeNull();
});

test("a client holding its session token cannot sign an altered plan", () => {
  const session = "session-1";
  const [payload] = signCsvPreview(session, scope, reviewed, start).split(".");
  const altered = Buffer.from(Buffer.from(payload, "base64url").toString().replace(reviewed, "b".repeat(64))).toString("base64url");
  const forged = createHmac("sha256", session).update("cms:csv-preview:v1\0").update(altered).digest("base64url");
  expect(verifyCsvPreview(session, scope, altered + "." + forged, start)).toBeNull();
});
