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

const CATALOG: Role[] = ["producto", "administrador"];
const PROMO: Role[] = ["marketing", "administrador"];
const EVERYONE: Role[] = ["marketing", "producto", "administrador"];
// Spec 002 R7: Marketing writes no catalog content. Spec 005 R7: media for everyone, banners and Mega Blog without Producto.
const EXPECTED: Record<Action, Role[]> = {
  "programs.write": CATALOG,
  "programs.state": CATALOG,
  "departures.write": CATALOG,
  "departures.state": CATALOG,
  "rates.write": CATALOG,
  "quotas.write": CATALOG,
  "taxonomies.write": CATALOG,
  "media.write": EVERYONE,
  "program_media.write": EVERYONE,
  "banners.write": PROMO,
  "banners.state": PROMO,
  "blog.sync": PROMO,
  "promotions.write": PROMO,
};
const TABLE = EVERYONE.flatMap((role) => (Object.keys(PERMISSIONS) as Action[]).map((action) => [role, action] as const));

test("R7 lists exactly the expected actions", () => {
  expect(Object.keys(PERMISSIONS).sort()).toEqual(Object.keys(EXPECTED).sort());
});

test.each(TABLE)("R7: %s → %s", async (role, action) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });

  const result = assertCan(action);

  if (EXPECTED[action].includes(role)) await expect(result).resolves.toEqual({ userId: "user-id", role });
  else await expect(result).rejects.toBeInstanceOf(ForbiddenError);
});

test.each(["programs.write", "media.write", "blog.sync"] as const)("without a session %s redirects to login", async (action) => {
  vi.mocked(validateSessionToken).mockResolvedValue(null);

  await expect(assertCan(action)).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/login;") });
});
