import { notFound, redirect } from "next/navigation";
import { afterEach, expect, test, vi } from "vitest";
import { ForbiddenError } from "./auth/dal";
import { logServerError } from "./log-server-error";

afterEach(() => vi.restoreAllMocks());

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
