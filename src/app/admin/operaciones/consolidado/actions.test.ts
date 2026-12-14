import { revalidatePath } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { validateSessionToken } from "../../../../lib/auth/session";
import { saveOperation, type SaveOperationInput } from "../../../../lib/operations/composite";
import { getDb } from "../../../../db/client";
import { operationDeadlinesAction, saveOperationAction } from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock(import("../../../../lib/auth/session"), async (original) => ({ ...(await original()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../../lib/operations/composite"), () => ({ saveOperation: vi.fn() }));
vi.mock(import("../../../../db/client"), () => ({ getDb: vi.fn() }));
vi.mock(import("../../../../lib/content/time"), () => ({ todayIn: () => "2026-12-13" }));

const input: SaveOperationInput = { departureId: "00000000-0000-4000-8000-000000000001", operationVersion: 3, initialQuota: 20 };
const stored = [
  { id: "dl-air", label: "T/L aéreo", dueOn: "2027-01-01", resolution: "Devuelto", closedAt: new Date("2026-12-01T10:00:00Z"), version: 1 },
  { id: "dl-1", label: "Devolución hoteles", dueOn: "2027-04-10", resolution: null, closedAt: null, version: 3 },
  { id: "dl-2", label: "Traslados", dueOn: "2026-12-20", resolution: "Pagado", closedAt: new Date("2026-12-02T10:00:00Z"), version: 2 },
];
const orderBy = vi.fn(async () => stored);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveOperation).mockResolvedValue({ ok: true });
  vi.mocked(getDb).mockReturnValue({ select: () => ({ from: () => ({ where: () => ({ orderBy }) }) }) } as unknown as ReturnType<typeof getDb>);
});

test.each(["producto", "administrador"] as const)("%s saves the operation data all or nothing and refreshes every Operations view", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role });
  expect(await saveOperationAction(input)).toEqual({ ok: true });
  expect(saveOperation).toHaveBeenCalledExactlyOnceWith(input);
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/admin/operaciones", "layout");
});

test.each(["marketing", "reservas", "ventas"] as const)("R2 %s cannot save operation data", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role });
  expect(await saveOperationAction(input)).toEqual({ error: "forbidden" });
  expect(saveOperation).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("R4 a conflict comes back as is and nothing is revalidated", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role: "producto" });
  vi.mocked(saveOperation).mockResolvedValue({ error: "conflict" });
  expect(await saveOperationAction(input)).toEqual({ error: "conflict" });
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("database errors keep only the operation name", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role: "producto" });
  vi.mocked(saveOperation).mockRejectedValue(Object.assign(new Error("secret detail"), { cause: { code: "23505" } }));
  await expect(saveOperationAction(input)).rejects.toThrow(/^saveOperation: database error 23505$/);
});

test("the editor reads only the stored extra deadlines with their level, never bookings or attachments", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role: "producto" });
  expect(await operationDeadlinesAction(input.departureId)).toEqual({ deadlines: [
    { id: "dl-1", label: "Devolución hoteles", dueOn: "2027-04-10", level: "gray", resolution: null, closedAt: null, version: 3 },
    { id: "dl-2", label: "Traslados", dueOn: "2026-12-20", level: "done", resolution: "Pagado", closedAt: "2026-12-02T10:00:00.000Z", version: 2 },
  ] });
  expect(await operationDeadlinesAction("not-an-id")).toEqual({ error: "validation" });
  expect(orderBy).toHaveBeenCalledOnce();
});

test.each(["marketing", "reservas", "ventas"] as const)("R2 %s cannot read the editor deadlines", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role });
  expect(await operationDeadlinesAction(input.departureId)).toEqual({ error: "forbidden" });
  expect(getDb).not.toHaveBeenCalled();
});
