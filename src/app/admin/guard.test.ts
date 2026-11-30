import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server";
import ts from "typescript";
import { beforeEach, expect, test, vi } from "vitest";
import { SESSION_COOKIE, validateSessionToken } from "../../lib/auth/session";
import { proxy } from "../../proxy";

vi.mock(import("../../lib/auth/session"), async (importOriginal) => ({
  ...(await importOriginal()),
  validateSessionToken: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(validateSessionToken).mockReset();
});

function isServerActionFile(source: ts.SourceFile) {
  for (const statement of source.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
    if (statement.expression.text === "use server") return true;
  }
  return false;
}

function hasSessionCheck(node: ts.Node): boolean {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    (node.expression.text === "verifySession" || node.expression.text === "requireRole")
  ) {
    return true;
  }
  return ts.forEachChild(node, hasSessionCheck) ?? false;
}

test("CMS pages and server action files call verifySession or requireRole", () => {
  const root = fileURLToPath(new URL(".", import.meta.url));
  const unguarded: string[] = [];

  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.[jt]sx?$/.test(entry.name)) continue;

    const path = join(entry.parentPath, entry.name);
    const relativePath = relative(root, path);
    if (relativePath.split(sep)[0] === "login") continue;

    const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
    if ((entry.name === "page.tsx" || isServerActionFile(source)) && !hasSessionCheck(source)) {
      unguarded.push(relativePath);
    }
  }

  expect(unguarded.sort()).toEqual([]);
});

test.each([
  ["GET", "/admin"],
  ["GET", "/admin/x"],
  ["HEAD", "/admin"],
])("redirects %s %s without a session cookie", async (method, path) => {
  const response = await proxy(new NextRequest(new URL(path, "https://example.com"), { method }));

  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("https://example.com/admin/login");
  expect(validateSessionToken).not.toHaveBeenCalled();
});

test.each([
  ["GET", "/admin", "unknown-token"],
  ["GET", "/admin", "expired-token"],
  ["HEAD", "/admin/x", "unknown-token"],
])("redirects %s %s with %s", async (method, path, token) => {
  vi.mocked(validateSessionToken).mockResolvedValueOnce(null);
  const request = new NextRequest(new URL(path, "https://example.com"), { method });
  request.cookies.set(SESSION_COOKIE, token);

  const response = await proxy(request);

  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("https://example.com/admin/login");
  expect(validateSessionToken).toHaveBeenCalledExactlyOnceWith(token);
});

test.each([
  ["GET", "/admin/login", undefined],
  ["GET", "/admin/login", "session-token"],
  ["POST", "/admin", undefined],
  ["POST", "/admin", "session-token"],
])("passes %s %s with session cookie %s", async (method, path, token) => {
  const request = new NextRequest(new URL(path, "https://example.com"), { method });
  if (token) request.cookies.set(SESSION_COOKIE, token);

  const response = await proxy(request);

  expect(response.headers.get("x-middleware-next")).toBe("1");
  expect(validateSessionToken).not.toHaveBeenCalled();
});

test("passes requests with a valid session", async () => {
  vi.mocked(validateSessionToken).mockResolvedValueOnce({ userId: "user-id", role: "administrador" });
  const request = new NextRequest("https://example.com/admin");
  request.cookies.set(SESSION_COOKIE, "session-token");

  const response = await proxy(request);

  expect(response.headers.get("x-middleware-next")).toBe("1");
  expect(validateSessionToken).toHaveBeenCalledExactlyOnceWith("session-token");
});
