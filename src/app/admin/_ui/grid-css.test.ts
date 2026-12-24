import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync(new URL("../../globals.css", import.meta.url), "utf8");

test.each([
  ["--color-mt-grid-divider", "#c1cfe2"],
  ["--color-mt-grid-heading-divider", "#adbfd8"],
  ["--color-mt-grid-frozen-divider", "#8fa8ca"],
  ["--color-mt-grid-row", "#e0e7ef"],
  ["--color-mt-grid-hover", "#edf3fa"],
  ["--color-mt-grid-header", "#f3f7fb"],
])("UX3 defines the grid token %s as in the prototype", (token, value) => {
  expect(css).toContain(`${token}: ${value};`);
});

test("the grid frame contains absolutely positioned labels so they cannot extend page scroll", () => {
  expect(css).toMatch(/\.mt-cms \.mt-excel-grid-frame \{[^}]*position: relative/);
});

test("UX3 ships the shared grid rules: frame focus, frozen columns and editable cells of 44 px", () => {
  for (const selector of [
    ".mt-cms .mt-excel-grid-frame:focus-visible",
    ".mt-cms .mt-excel-grid > thead > tr > th",
    ".mt-cms .mt-excel-grid > tbody > .mt-excel-group-row > td",
    ".mt-cms .mt-excel-grid > tbody > .mt-excel-data-row[data-selected]",
    ".mt-cms .mt-excel-grid .mt-excel-frozen-edge",
    ".mt-cms .mt-excel-cell:hover",
    ".mt-cms .mt-excel-cell:focus-visible",
  ]) expect(css).toContain(`${selector} {`);
  expect(css).toMatch(/\.mt-cms \.mt-excel-cell \{[^}]*min-block-size: 2\.75rem/);
  expect(css).toMatch(/\.mt-cms \.mt-excel-grid \.mt-excel-frozen \{[^}]*position: sticky/);
});
