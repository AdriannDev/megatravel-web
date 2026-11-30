import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { expect, test } from "vitest";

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
