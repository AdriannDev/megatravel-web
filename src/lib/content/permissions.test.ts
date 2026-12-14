import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "../auth/dal";
import { type Role, validateSessionToken } from "../auth/session";
import { assertCan, can, PERMISSIONS, type Action } from "./permissions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock(import("../auth/session"), async (importOriginal) => ({
  ...(await importOriginal()), validateSessionToken: vi.fn(),
}));

beforeEach(() => vi.mocked(validateSessionToken).mockReset());

const roles = ["administrador", "producto", "marketing", "ventas", "reservas"] as const satisfies readonly Role[];
const expected: readonly (readonly [Action, readonly Role[]])[] = [
  ["programs.write", ["producto", "administrador"]],
  ["programs.state", ["producto", "administrador"]],
  ["departures.write", ["producto", "administrador"]],
  ["departures.state", ["producto", "administrador"]],
  ["rates.write", ["producto", "administrador"]],
  ["operations.view", roles],
  ["operations.write", ["producto", "administrador"]],
  ["operations.movements", ["producto", "reservas", "administrador"]],
  ["operations.state", ["producto", "administrador"]],
  ["bookings.view", ["producto", "reservas", "ventas", "administrador"]],
  ["bookings.write", ["reservas", "administrador"]],
  ["operations.alerts.read", roles],
  ["taxonomies.write", ["producto", "administrador"]],
  ["promotions.assign", ["producto", "administrador"]],
  ["settings.write", ["administrador"]],
  ["users.manage", ["administrador"]],
  ["audit.read", ["producto", "administrador"]],
  ["media.read", roles],
  ["media.write", ["marketing", "producto", "administrador"]],
  ["media.delete", ["administrador"]],
  ["program_media.write", ["marketing", "producto", "administrador"]],
  ["banners.write", ["marketing", "producto", "administrador"]],
  ["banners.state", ["marketing", "producto", "administrador"]],
  ["blog.sync", ["marketing", "producto", "administrador"]],
  ["promotions.write", ["marketing", "administrador"]],
];

describe("CMS permission matrix", () => {
  it("contains exactly the specified actions", () => {
    expect(Object.keys(PERMISSIONS).sort()).toEqual(expected.map(([action]) => action).sort());
  });

  it.each(expected.flatMap(([action, allowed]) =>
    roles.map((role) => ({ action, role, allowed: allowed.includes(role) })),
  ))("$action for $role is $allowed", async ({ action, role, allowed }) => {
    expect(can(action, role)).toBe(allowed);

    vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });
    const session = assertCan(action);
    if (allowed) await expect(session).resolves.toEqual({ userId: "user-id", role });
    else await expect(session).rejects.toBeInstanceOf(ForbiddenError);
  });

  it.each(["programs.write", "media.write", "blog.sync"] as const)("without a session %s redirects to login", async (action) => {
    vi.mocked(validateSessionToken).mockResolvedValue(null);
    await expect(assertCan(action)).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/login;") });
  });
});
