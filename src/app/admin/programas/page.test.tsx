import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listPrograms, searchPrograms } from "../../../lib/content/editor";
import { SearchResults } from "../_shell/search";
import { CascadeCounts, removeProgram } from "./_programas/delete";
import { submitProgram } from "./_programas/new";
import { confirmDelete, createProgram, previewDelete, searchProgramsAction } from "./actions";
import ProgramsPage from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/editor", () => ({ listPrograms: vi.fn(), searchPrograms: vi.fn() }));
vi.mock("./actions", async (actual) => ({
  ...(await actual<typeof import("./actions")>()), createProgram: vi.fn(), previewDelete: vi.fn(), confirmDelete: vi.fn(),
}));

const program = { id: "peru", mtpeCode: 10038, title: "Circuito Perú", zone: "Perú", cities: ["Cusco"] };
const confirmation = { counts: { departures: 3, program_rates: 0 }, token: "preview-token" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listPrograms).mockResolvedValue([{
    ...program, state: "publicado", completeness: { blocks: [], ready: 4 }, activeDepartures: 3, minPrice: 300,
  }]);
});

test.each(["administrador", "producto", "marketing"] as const)("renders the listing with the actions for %s", async (role) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const stream = await renderToReadableStream(<ProgramsPage searchParams={Promise.resolve({ nuevo: "" })} />);
  await stream.allReady;
  const html = await new Response(stream).text();
  expect(html).toContain("MTPE-10038");
  expect(html).toMatch(/4(?:<!-- -->)?\/9 bloques listos/);
  expect(html).toContain('href="/admin/programas/peru"');
  expect(html.includes('aria-label="Eliminar Circuito Perú"')).toBe(role === "administrador");
  expect(html.includes('aria-labelledby="titulo-alta"')).toBe(role !== "marketing");
  expect(html.includes("Solo lectura")).toBe(role === "marketing");
});

test.each(["", "MTPE-10038", "10038"])("validates %j and submits numeric MTPE", async (code) => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ mtpeCode: code, title: program.title, days: "2", nights: "0" })) data.set(name, value);
  const navigate = vi.fn();
  if (!code) {
    expect(await submitProgram(data, navigate)).toMatchObject({ field: "mtpeCode" });
    expect(createProgram).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    return;
  }
  vi.mocked(createProgram).mockResolvedValueOnce({ error: "DUPLICATE_CODE" }).mockResolvedValueOnce({ id: program.id, mtpeCode: 10038, version: 1 });
  expect(await submitProgram(data, navigate)).toEqual({ field: "mtpeCode", message: "El código MTPE ya existe. Introduce otro código" });
  expect(createProgram).toHaveBeenCalledExactlyOnceWith({ mtpeCode: 10038, title: program.title, days: 2, nights: 0 });
  expect(navigate).not.toHaveBeenCalled();
  expect(data.get("mtpeCode")).toBe(code);
  await submitProgram(data, navigate);
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/admin/programas/peru");
});

test("previews every cascade count and submits its unchanged confirmation only when requested", async () => {
  vi.mocked(previewDelete).mockResolvedValue(confirmation);
  vi.mocked(confirmDelete).mockResolvedValue({ deleted: confirmation.counts });
  expect(await removeProgram(program.id)).toEqual(confirmation);
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("program", program.id);
  expect(confirmDelete).not.toHaveBeenCalled();
  expect(renderToStaticMarkup(<CascadeCounts counts={confirmation.counts} />)).toMatch(/Salidas<\/dt><dd>3<\/dd>.*Tarifas<\/dt><dd>0/);
  await removeProgram(program.id, confirmation);
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("program", program.id, confirmation);
});

test.each(["MTPE-10038", "10038"])("searches %s with a CMS session and links to the editor", async (query) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(searchPrograms).mockResolvedValue([program]);
  const rows = await searchProgramsAction(query);
  expect(verifySession).toHaveBeenCalledOnce();
  expect(searchPrograms).toHaveBeenCalledExactlyOnceWith(query);
  expect(renderToStaticMarkup(<SearchResults rows={rows} close={vi.fn()} />)).toMatch(/href="\/admin\/programas\/peru"[^>]*>MTPE-10038 · Circuito Perú/);
});
