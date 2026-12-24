import { expect, it, vi } from "vitest";
import { internalFormat } from "../../../../lib/imports/fixtures/internal-format";
import { readWord } from "../../../../lib/imports/word";
import { createProgramFromWordAction } from "../actions";
import { submitProgram } from "./new";

vi.mock("../actions", () => ({ createProgramFromWordAction: vi.fn() }));

it("reports departures when opening a new draft from Word", async () => {
  const { blocks } = readWord(internalFormat(), { today: "2026-12-01" });
  const data = new FormData();
  for (const [key, value] of Object.entries(blocks.general.data)) data.set(key, String(value));
  const open = vi.fn();
  const draft = { id: "new", mtpeCode: 845321, version: 1, departures: { created: 2, skipped: [] } };
  vi.mocked(createProgramFromWordAction).mockResolvedValueOnce(draft);
  const selection = Object.fromEntries(Object.entries(blocks).map(([key, block]) => [key, block.data]));
  await submitProgram(data, open, undefined, selection);
  expect(createProgramFromWordAction).toHaveBeenCalledWith(expect.anything(), selection);
  expect(open).toHaveBeenCalledWith("/admin/programas/new", "Se crearon 2 salidas en borrador.");
  vi.clearAllMocks();
});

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
