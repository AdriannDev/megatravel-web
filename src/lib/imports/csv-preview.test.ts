import { createHmac } from "node:crypto";
import { expect, test, vi } from "vitest";
import { signCsvPreview, verifyCsvPreview } from "./csv-preview";

const signingKey = vi.hoisted(() => Buffer.alloc(32, 19));
vi.mock("node:crypto", async (original) => ({ ...await original<typeof import("node:crypto")>(), randomBytes: () => signingKey }));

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

test("021 R6 invalidates previous program proofs and preserves the departure format", () => {
  const programScope = { ...scope, dataset: "programs" } as const;
  const session = "session-1";
  const oldProof = (token: string) => {
    const [payload] = token.split(".");
    const signature = createHmac("sha256", signingKey).update("cms:csv-preview:v1\0").update(session).update("\0").update(payload).digest("base64url");
    return `${payload}.${signature}`;
  };
  const token = signCsvPreview(session, programScope, reviewed, start);
  expect(verifyCsvPreview(session, programScope, token, start)).toBe(reviewed);
  expect(verifyCsvPreview(session, programScope, oldProof(token), start)).toBeNull();
  expect(signCsvPreview(session, scope, reviewed, start)).toBe(oldProof(signCsvPreview(session, scope, reviewed, start)));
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
