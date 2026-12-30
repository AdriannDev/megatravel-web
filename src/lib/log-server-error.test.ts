import { once } from "node:events";
import { createServer } from "node:net";
import { DrizzleQueryError, sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { afterEach, expect, test, vi } from "vitest";
import { ForbiddenError } from "./auth/dal";
import { redactDbErrors } from "./auth/session";
import { logServerError } from "./log-server-error";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("logs only the operation, error name and nested SQLSTATE and returns the fallback", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const cause = Object.assign(new Error("postgres://private-host"), {
    code: "08006", detail: "private token 123",
  });
  const error = new TypeError("query with alice@example.test", { cause });
  await expect(Promise.reject(error).catch((reason) => logServerError("listPrograms", reason, null))).resolves.toBeNull();
  expect(log.mock.calls).toEqual([["listPrograms TypeError 08006"]]);
});

test("accepts a direct SQLSTATE and discards unexpected names, codes and thrown values", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = Object.assign(new Error("private"), { code: "23505" });
  const injected = Object.assign(new Error("private"), { name: "sensitiveToken", code: "a@b.test" });
  expect(logServerError("load", error, undefined)).toBeUndefined();
  logServerError("load", injected, null);
  logServerError("load", "private token", null);
  expect(log.mock.calls).toEqual([["load Error 23505"], ["load Error"], ["load Error"]]);
});

test("logs an allow-listed system code from the error or its cause", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const reset = Object.assign(new Error("private host"), { code: "ECONNRESET" });
  const timeout = Object.assign(new Error("private host"), { code: "ETIMEDOUT" });

  logServerError("load", reset, null);
  logServerError("load", new Error("private query", { cause: timeout }), null);

  expect(log.mock.calls).toEqual([["load Error ECONNRESET"], ["load Error ETIMEDOUT"]]);
});

test("logs the first refusal from a dual-stack AggregateError, including under Drizzle", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const ipv6 = Object.assign(new Error("private IPv6 address"), {
    code: "ECONNREFUSED", address: "::1", port: 12345,
  });
  const ipv4 = Object.assign(new Error("private IPv4 address"), { code: "EHOSTUNREACH" });
  const refusal = new AggregateError([ipv6, ipv4], "private connection string");

  logServerError("load", refusal, null);
  logServerError("load", new DrizzleQueryError("select private_column", ["alice@example.test"], refusal), null);

  expect(log.mock.calls).toEqual([["load AggregateError ECONNREFUSED"], ["load Error ECONNREFUSED"]]);
});

test("drops an unknown system code and ignores later aggregate entries", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const unknown = Object.assign(new Error("private"), { code: "EPRIVATE_TOKEN" });
  const refusal = Object.assign(new Error("private host"), { code: "ECONNREFUSED" });

  logServerError("load", new AggregateError([unknown, refusal], "private"), null);

  expect(log.mock.calls).toEqual([["load AggregateError"]]);
});

test.each([
  ["23505", "23505"],
  ["ECONNREFUSED", "ECONNREFUSED"],
  ["EPRIVATE_TOKEN", undefined],
])("passes only a recognized database code into the log (%s)", async (code, expectedCode) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const cause = Object.assign(new Error("private host and port"), { code });
  const error = new DrizzleQueryError("select private_column", ["alice@example.test"], cause);

  const redacted = await redactDbErrors("validateSession", () => Promise.reject(error)).catch((reason: unknown) => reason);

  expect(redacted).toBeInstanceOf(Error);
  const suffix = expectedCode ? ` ${expectedCode}` : "";
  expect(redacted).toHaveProperty("message", `validateSession: database error${suffix}`);
  if (expectedCode) {
    expect(redacted).toHaveProperty("code", expectedCode);
  } else {
    expect(redacted).not.toHaveProperty("code");
  }
  expect(redacted).not.toHaveProperty("cause");
  logServerError("load", redacted, null);
  expect(log.mock.calls).toEqual([[`load Error${suffix}`]]);
});

test("logs a refused connection from getDb on a closed loopback port", async () => {
  const listener = createServer();
  const listening = once(listener, "listening");
  listener.listen(0, "127.0.0.1");
  await listening;
  const address = listener.address();
  const closed = once(listener, "close");
  listener.close();
  await closed;
  if (!address || typeof address === "string") throw new Error("Expected a TCP address");

  vi.stubEnv("DATABASE_URL", `postgres://private-user@127.0.0.1:${address.port}/private-db`);
  vi.resetModules();
  const { getDb } = await import("../db/client");
  const db = getDb();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});

  try {
    const rows = await db.execute(sql`select ${"private-parameter"}`).catch((error: unknown) =>
      logServerError("load", error, null));
    expect(rows).toBeNull();
    expect(log.mock.calls).toEqual([["load Error ECONNREFUSED"]]);
  } finally {
    await db.$client.end();
  }
});

test("preserves the fallback when a thrown value has an unreadable code", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = new Error("private");
  Object.defineProperty(error, "code", { get() { throw new Error("private"); } });
  expect(logServerError("load", error, null)).toBeNull();
  expect(log).not.toHaveBeenCalled();
});

test.each([
  ["redirect", () => redirect("/private")],
  ["not found", () => notFound()],
  ["prerender interruption", () => { throw Object.assign(new Error("private"), { digest: "NEXT_PRERENDER_INTERRUPTED" }); }],
  ["prerender hanging promise", () => { throw Object.assign(new Error("private"), { digest: "HANGING_PROMISE_REJECTION" }); }],
  ["forbidden", () => { throw new ForbiddenError("private"); }],
] as const)("returns the fallback silently for %s", async (_label, fail) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(Promise.resolve().then(fail).catch((error) => logServerError("load", error, null))).resolves.toBeNull();
  expect(log).not.toHaveBeenCalled();
});
