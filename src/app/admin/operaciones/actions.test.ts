import { revalidatePath } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { validateSessionToken } from "../../../lib/auth/session";
import { listAlerts, type AlertItem } from "../../../lib/operations/alert-list";
import { markAlertsRead } from "../../../lib/operations/alerts";
import { markAlertsReadAction } from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock(import("../../../lib/auth/session"), async (original) => ({ ...(await original()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../lib/operations/alerts"), () => ({ markAlertsRead: vi.fn() }));
vi.mock(import("../../../lib/operations/alert-list"), () => ({ listAlerts: vi.fn() }));

const keys = ["00000000-0000-4000-8000-000000000001:00000000-0000-4000-8000-000000000002:red"];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(markAlertsRead).mockResolvedValue({ marked: 1 });
});

test.each(["administrador", "producto", "marketing", "reservas", "ventas"] as const)(
  "R8 %s marks its own notices read and refreshes the Operations views, bell and counter", async (role) => {
    vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role });
    expect(await markAlertsReadAction(keys)).toEqual({ marked: 1 });
    expect(markAlertsRead).toHaveBeenCalledExactlyOnceWith("user-1", keys);
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/admin", "layout");
  },
);

test("R8 a rejected write does not revalidate", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role: "ventas" });
  vi.mocked(markAlertsRead).mockResolvedValue({ error: "validation" });
  expect(await markAlertsReadAction(["bad"])).toEqual({ error: "validation" });
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("R8 «all» marks every unread notice the bell counts, not the read, done or outside ones", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-1", role: "reservas" });
  const alert = (key: string, level: AlertItem["level"], read = false) => ({ key, level, read }) as AlertItem;
  vi.mocked(listAlerts).mockResolvedValue([
    alert("a", "black"), alert("b", "missing"), alert("c", "gray", true), alert("d", "done"), alert("e", "outside"), alert("f", "amber"),
  ]);
  await markAlertsReadAction("all");
  expect(listAlerts).toHaveBeenCalledExactlyOnceWith("user-1");
  expect(markAlertsRead).toHaveBeenCalledExactlyOnceWith("user-1", ["a", "b", "f"]);
});

test("R2 without a session the action redirects to login before reading anything", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue(null);
  await expect(markAlertsReadAction("all")).rejects.toThrow();
  expect(listAlerts).not.toHaveBeenCalled();
  expect(markAlertsRead).not.toHaveBeenCalled();
});
