import { expect, test } from "vitest";
import { hashPassword, verifyPassword } from "./password";

const PASSWORD = "correct horse battery staple";

test("hashes with argon2id and the ADR-003 parameters in PHC format", async () => {
  const hash = await hashPassword(PASSWORD);

  expect(hash.startsWith("$argon2id$v=19$m=19456,t=2,p=1$")).toBe(true);
  expect(hash).not.toContain(PASSWORD);
});

test("uses a random salt: two hashes of the same password differ", async () => {
  const [first, second] = await Promise.all([hashPassword(PASSWORD), hashPassword(PASSWORD)]);

  expect(first).not.toBe(second);
});

test("verifies the correct password and rejects any other", async () => {
  const hash = await hashPassword(PASSWORD);

  expect(await verifyPassword(PASSWORD, hash)).toBe(true);
  expect(await verifyPassword("wrong password", hash)).toBe(false);
  expect(await verifyPassword("", hash)).toBe(false);
});

test("rejects a value that is not an argon2id PHC string", async () => {
  expect(await verifyPassword(PASSWORD, PASSWORD)).toBe(false);
  expect(await verifyPassword(PASSWORD, "$argon2id$v=19$m=19456,t=2,p=1$c2FsdA$aGFzaA")).toBe(false);
});

test("rejects a hash whose salt or tag is not canonical base64 of 16 and 32 bytes", async () => {
  const hash = await hashPassword(PASSWORD);
  const [prefix, salt, tag] = [hash.slice(0, 31), hash.slice(31, 53), hash.slice(54)];

  expect(await verifyPassword(PASSWORD, `${prefix}${salt.slice(0, 13)}$${tag}`)).toBe(false);
  expect(await verifyPassword(PASSWORD, `${prefix}${salt}==$${tag}`)).toBe(false);
  expect(await verifyPassword(PASSWORD, `${prefix}${salt}$${tag.slice(0, -4)}`)).toBe(false);
});
