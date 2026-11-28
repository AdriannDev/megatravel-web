import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { hashToken, redactDbErrors } from "./session";

// Database behaviour of sessions is covered through verifySession (dal.test.ts) and login/logout (actions.test.ts).

test("the session id is the SHA-256 hex of the token, never the token", () => {
  const token = "dG9rZW4tZm9yLXRlc3Rz";

  expect(hashToken(token)).toBe(createHash("sha256").update(token).digest("hex"));
  expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/);
  expect(hashToken(token)).not.toContain(token);
});

test("R10: database errors keep the SQLSTATE but drop query params", async () => {
  const leak = new Error("Failed query: select ... params: ana@example.test", {
    cause: Object.assign(new Error("duplicate key"), { code: "23505" }),
  });

  const error = await redactDbErrors("login", () => Promise.reject(leak)).catch((e: Error) => e);

  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toBe("login: database error 23505");
  expect((error as Error).cause).toBeUndefined();
});

test("redactDbErrors returns the result when the query succeeds", async () => {
  await expect(redactDbErrors("op", async () => 42)).resolves.toBe(42);
});
