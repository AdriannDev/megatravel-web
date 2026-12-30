import { beforeEach, expect, test, vi } from "vitest";
import { validateSessionToken } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import { assignPromotion } from "../../../lib/content/promotions";
import * as promotionActions from "../promociones/actions";
import { assignPromotionAction } from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock(import("../../../lib/auth/session"), async (original) => ({ ...(await original()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../lib/content/promotions"), async (original) => ({ ...(await original()), assignPromotion: vi.fn() }));
vi.mock(import("../../../lib/content/cache"), () => ({ invalidateOnSuccess: vi.fn((result) => result) }));

const departureId = "00000000-0000-4000-8000-000000000001";
const promotionId = "00000000-0000-4000-8000-000000000002";
const targets = [{ id: departureId, version: 1 }];
const result = { departures: [{ id: departureId, version: 2 }] };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(assignPromotion).mockResolvedValue(result);
});

test("Promociones exposes no action for assigning a promotion", () => {
  expect(promotionActions).not.toHaveProperty("assignPromotion");
});

test.each(["marketing", "ventas", "reservas"] as const)("%s cannot assign a promotion", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role });
  expect(await assignPromotionAction(targets, promotionId)).toEqual({ error: "forbidden" });
  expect(assignPromotion).not.toHaveBeenCalled();
  expect(invalidateOnSuccess).not.toHaveBeenCalled();
});

test.each(["producto", "administrador"] as const)("%s can assign a promotion", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role });
  expect(await assignPromotionAction(targets, promotionId)).toEqual(result);
  expect(assignPromotion).toHaveBeenCalledExactlyOnceWith(targets, promotionId, "user");
  expect(invalidateOnSuccess).toHaveBeenCalledOnce();
});
