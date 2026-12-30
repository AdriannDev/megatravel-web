import { describe, expect, test } from "vitest";
import { formatMtpe, parseMtpe } from "./mtpe";

describe("mtpe (R21)", () => {
  test("formatMtpe adds the prefix", () => {
    expect(formatMtpe(10038)).toBe("MTPE-10038");
  });

  test.each(["MTPE-10038", "mtpe-10038", " 10038 ", "10038"])("parseMtpe(%j) → 10038", (text) => {
    expect(parseMtpe(text)).toBe(10038);
  });

  test.each(["MTPE-", "0", "-5", "10038a", "", "MTPE-0", "2147483648", "MTPE 10038"])("parseMtpe(%j) → null", (text) => {
    expect(parseMtpe(text)).toBeNull();
  });
});
