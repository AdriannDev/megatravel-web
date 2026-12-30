import { expect, test } from "vitest";
import { buildPublicProgramPath, parsePublicProgramSegment } from "./public-program-url";

test("the public title becomes a lowercase ASCII slug while the MTPE stays the identity", () => {
  expect(buildPublicProgramPath(10038, " ¡Perú, São Paulo & Bogotá 2027! ")).toBe("/programas/10038-peru-sao-paulo-bogota-2027");
  expect(buildPublicProgramPath(10039, " ¡Perú, São Paulo & Bogotá 2027! ")).toBe("/programas/10039-peru-sao-paulo-bogota-2027");
  expect(buildPublicProgramPath(1, "☀️!!!")).toBe("/programas/1-programa");
});

test("the slug is at most 80 characters and has no trailing separator after truncation", () => {
  expect(buildPublicProgramPath(1, `${"a".repeat(79)} b`)).toBe(`/programas/1-${"a".repeat(79)}`);
  expect(buildPublicProgramPath(1, "a".repeat(81))).toBe(`/programas/1-${"a".repeat(80)}`);
});

test.each(["2147483647", "2147483647-old-2", `2147483647-${"a".repeat(80)}`])("reads the MTPE from %s", (segment) => {
  expect(parsePublicProgramSegment(segment)).toBe(2_147_483_647);
});

test.each([
  "0", "01-peru", "2147483648-peru", "1-", "1--peru", "1-peru-", "1-Peru", "1-perú", "1-per%75", "1-peru/otro",
  "1-peru?x=1", "1-peru#x", "1-peru\n", `1-${"a".repeat(81)}`,
])("rejects the malformed segment %j", (segment) => {
  expect(parsePublicProgramSegment(segment)).toBeNull();
});
