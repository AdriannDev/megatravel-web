import { readdirSync, readFileSync } from "node:fs";
import { flagPath } from "./country-airline";
import { expect, test } from "vitest";

test("all ISO flags are local, passive SVGs with no external resources", () => {
  const files = readdirSync("public/flags").filter((file) => file.endsWith(".svg"));
  expect(files).toHaveLength(249);
  for (const file of files) {
    expect(file).toMatch(/^[a-z]{2}\.svg$/);
    const svg = readFileSync(`public/flags/${file}`, "utf8");
    expect(svg, file).toMatch(/^<svg\s/);
    expect(svg, file).not.toMatch(
      /<(?:[\w-]+:)?(?:script|style|foreignObject|animate\w*|set|image|iframe)\b|<!|<\?|\son[\w:-]+\s*=|@import|(?:href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i,
    );
  }
});

test("only codes with a file resolve, regardless of letter case", () => {
  const files = new Set(readdirSync("public/flags"));
  for (const first of "abcdefghijklmnopqrstuvwxyz") {
    for (const second of "abcdefghijklmnopqrstuvwxyz") {
      const file = first + second + ".svg";
      expect(flagPath(first.toUpperCase() + second)).toBe(files.has(file) ? "/flags/" + file : null);
    }
  }
  for (const invalid of [null, "", "../pe", "PE ", "USA", "p/"]) expect(flagPath(invalid)).toBeNull();
});
