import { expect, it, vi } from "vitest";
import { createProgramFromWordAction } from "../actions";
import { submitProgram } from "./new";

vi.mock("../actions", () => ({ createProgramFromWordAction: vi.fn() }));

it("waits for required fields, then creates one draft with the reviewed data and the user's corrections", async () => {
  const data = new FormData();
  const selection = { general: { title: "Original" }, rates: [{ label: "Doble", amount: 160 }] };
  const open = vi.fn();
  data.set("mtpeCode", "990011");
  data.set("title", "Corregido");
  data.set("days", "3");
  expect(await submitProgram(data, open, undefined, selection)).toMatchObject({ field: "nights" });
  expect(createProgramFromWordAction).not.toHaveBeenCalled();
  data.set("nights", "2");
  vi.mocked(createProgramFromWordAction).mockResolvedValue({ id: "draft", mtpeCode: 990011, version: 1 });
  expect(await submitProgram(data, open, undefined, selection)).toBeNull();
  expect(createProgramFromWordAction).toHaveBeenCalledWith({ mtpeCode: 990011, title: "Corregido", days: 3, nights: 2 }, selection);
  expect(open).toHaveBeenCalledWith("/admin/programas/draft");
});
