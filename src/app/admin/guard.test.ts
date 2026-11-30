import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server";
import ts from "typescript";
import { expect, test } from "vitest";
import { SESSION_COOKIE } from "../../lib/auth/session";
import { proxy } from "../../proxy";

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
])("redirects %s %s without a session cookie", (method, path) => {
  const response = proxy(new NextRequest(new URL(path, "https://example.com"), { method }));

  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("https://example.com/admin/login");
});

test.each([
  ["GET", "/admin/login"],
  ["POST", "/admin"],
])("passes %s %s without a session cookie", (method, path) => {
  const response = proxy(new NextRequest(new URL(path, "https://example.com"), { method }));

  expect(response.headers.get("x-middleware-next")).toBe("1");
});

test("passes requests carrying the cookie named by SESSION_COOKIE", () => {
  const request = new NextRequest("https://example.com/admin");
  request.cookies.set(SESSION_COOKIE, "session-token");

  expect(proxy(request).headers.get("x-middleware-next")).toBe("1");
});
