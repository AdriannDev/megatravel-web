import { expect, test } from "vitest";
import * as validation from "./booking-validation";

const { validateBookingField } = validation;

test.each([
  ["externalId", ["0", "12345678901234567890"], ["", "12A", "123456789012345678901", " 12", "12\n"]],
  ["name", ["María-José D’Ávila Jr.", "Jose\u0301 Peña"], ["", "Juan1", "A / B"]],
  ["advisor", ["Luz D'Ávila", "Ñusta A."], ["", "Ana2", "Ana_"]],
  ["agencyCity", ["San Martín", "St. John's"], ["Lima2", "Lima@"]],
  ["heldSeats", [1, 9999, "9999"], [0, 10000, 1.5, "1e2", "-1"]],
] as const)("validates the format and bounds of %s", (field, accepted, rejected) => {
  for (const value of accepted) expect(validateBookingField(field, value, { required: true })).toBeUndefined();
  for (const value of rejected) expect(validateBookingField(field, value, { required: true })).toEqual(expect.any(String));
});

test.each([
  ["dni", ["00123456"], ["1234567", "123456789", "1234ABCD", " 00123456"]],
  ["carnet_extranjeria", ["AB1234567", "AB1234567890"], ["AB123456", "AB12345678901", "AB1234-67"]],
  ["pasaporte", ["PA1234", "PA1234567890"], ["PA123", "PA12345678901", "PA12 4"]],
] as const)("validates the number for %s", (documentType, accepted, rejected) => {
  const options = { documentType, required: true };
  for (const value of accepted) expect(validateBookingField("documentNumber", value, options)).toBeUndefined();
  for (const value of rejected) expect(validateBookingField("documentNumber", value, options)).toEqual(expect.any(String));
});

test("a separation can omit its advisor and agency city", () => {
  expect(validateBookingField("advisor", null)).toBeUndefined();
  expect(validateBookingField("agencyCity", "")).toBeUndefined();
});
