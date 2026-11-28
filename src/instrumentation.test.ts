import fs from "node:fs";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { register } from "./instrumentation";

beforeEach(() => {
  vi.stubEnv("NEXT_PHASE", undefined);
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("DATABASE_URL", "postgresql://localhost/megatravel_test");
  vi.spyOn(fs, "writeSync").mockReturnValue(0);
  vi.spyOn(process, "exit").mockImplementation(() => {
    throw new Error("startup terminated");
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("fails at startup when DATABASE_URL is missing", () => {
  vi.stubEnv("DATABASE_URL", undefined);
  expect(register).toThrow("startup terminated");
  expect(fs.writeSync).toHaveBeenCalledWith(process.stderr.fd, "DATABASE_URL is required\n");
  expect(process.exit).toHaveBeenCalledExactlyOnceWith(1);
});

test("fails at startup when crypto.argon2 is missing", () => {
  vi.spyOn(process, "getBuiltinModule").mockReturnValueOnce({});
  expect(register).toThrow("startup terminated");
  expect(fs.writeSync).toHaveBeenCalledWith(process.stderr.fd, "crypto.argon2 is required\n");
  expect(process.exit).toHaveBeenCalledExactlyOnceWith(1);
});

test("allows startup when both requirements are present", () => {
  expect(register).not.toThrow();
});

test("allows a production build without a database URL", () => {
  vi.stubEnv("NEXT_PHASE", PHASE_PRODUCTION_BUILD);
  vi.stubEnv("DATABASE_URL", undefined);
  expect(register).not.toThrow();
});
