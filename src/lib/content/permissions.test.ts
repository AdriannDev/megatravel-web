import { beforeEach, expect, test, vi } from "vitest";
import { ForbiddenError } from "../auth/dal";
import { type Role, validateSessionToken } from "../auth/session";
import { type Action, PERMISSIONS, assertCan } from "./permissions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock(import("../auth/session"), async (importOriginal) => ({
  ...(await importOriginal()),
  validateSessionToken: vi.fn(),
}));

beforeEach(() => vi.mocked(validateSessionToken).mockReset());

const ACTIONS = Object.keys(PERMISSIONS) as Action[];
// R7: Marketing writes no programs, departures, rates, quotas or taxonomies; Producto does; Administrador does everything.
const ALLOWED: Record<Role, boolean> = { marketing: false, producto: true, administrador: true };
const TABLE = (Object.keys(ALLOWED) as Role[]).flatMap((role) => ACTIONS.map((action) => [role, action] as const));

test("R7 covers programs, departures, rates, quotas and taxonomies", () => {
  expect(ACTIONS.map((action) => action.split(".")[0])).toEqual(
    expect.arrayContaining(["programs", "departures", "rates", "quotas", "taxonomies"]),
  );
});

test.each(TABLE)("R7: %s → %s", async (role, action) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });

  const result = assertCan(action);

  if (ALLOWED[role]) await expect(result).resolves.toEqual({ userId: "user-id", role });
  else await expect(result).rejects.toBeInstanceOf(ForbiddenError);
});

test("without a session assertCan redirects to login", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue(null);

  await expect(assertCan("programs.write")).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/login;") });
});
