import { expect, test, vi } from "vitest";
import { handlePickerImageUpload } from "../../../../lib/media/picker";
import { POST } from "./route";

vi.mock("../../../../lib/media/picker", () => ({ handlePickerImageUpload: vi.fn() }));

test.each(["banners", "tours", "otro"])("R7 hands the %s upload to the picker with its context", async (contexto) => {
  const answer = Response.json({ data: {} }, { status: 201 });
  vi.mocked(handlePickerImageUpload).mockResolvedValueOnce(answer);
  const request = new Request(`http://localhost/admin/selector-medios/${contexto}`, { method: "POST" });
  expect(await POST(request, { params: Promise.resolve({ contexto }) })).toBe(answer);
  expect(handlePickerImageUpload).toHaveBeenLastCalledWith(contexto, request);
});
