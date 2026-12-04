import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listCatalogItems } from "../../../lib/content/catalogs";
import { CatalogAlert, saveCatalog } from "./_catalogos/editor";
import CatalogPage from "./[tipo]/page";
import { upsertCatalogItemAction } from "./actions";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/catalogs", () => ({ listCatalogItems: vi.fn() }));
vi.mock("./actions", () => ({ upsertCatalogItemAction: vi.fn() }));
vi.mock("../programas/actions", () => ({ previewDelete: vi.fn(), confirmDelete: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ refresh: vi.fn() }),
}));

const country = { id: "pa", name: "Perú", iso2: "PE", flagKey: null };
const page = (tipo: string) => CatalogPage({ params: Promise.resolve({ tipo }) });
const html = async (tipo: string) => new Response(await renderToReadableStream(await page(tipo))).text();

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(listCatalogItems).mockResolvedValue([country]);
});

test.each([
  ["paises", "country", country, ["Perú", "PE"]],
  ["aerolineas", "airline", { id: "ae", name: "Aerolínea", iata: "L8", color: "#142536", logoKey: null }, ["L8", "background-color:#142536"]],
  ["tours-opcionales", "tour", { id: "to", name: "Visita", body: "Recorrido", amount: "0.00" }, ["Visita", "Recorrido", "0.00"]],
  ["destinos", "zone", { id: "de", name: "Europa" }, ["Europa"]],
  ["categorias-de-hotel", "hotelCategory", { id: "ho", name: "Superior" }, ["Superior"]],
  ["categorias", "category", { id: "ca", name: "Aventura" }, ["Aventura"]],
  ["origenes", "origin", { id: "or", name: "Lima" }, ["Lima"]],
  ["navieras", "cruiseLine", { id: "na", name: "Pacífico" }, ["Pacífico"]],
] as const)("renders %s from its matching catalog", async (slug, kind, item, details) => {
  vi.mocked(listCatalogItems).mockResolvedValueOnce([item]);
  const markup = await html(slug);
  expect(listCatalogItems).toHaveBeenCalledExactlyOnceWith(kind);
  for (const text of details) expect(markup).toContain(text);
  expect(markup).toMatch(new RegExp(`<a aria-current="page"[^>]*href="/admin/catalogos/${slug}"`));
  for (const host of ["flag" + "cdn", "kiwi" + ".com"]) expect(markup).not.toContain(host);
});

test.each([
  ["marketing", true, false, false],
  ["producto", false, true, false],
  ["administrador", false, true, true],
] as const)("renders the allowed controls for %s", async (role, readOnly, canWrite, canDelete) => {
  vi.mocked(verifySession).mockResolvedValueOnce({ userId: "user", role });
  const markup = await html("paises");
  expect(markup.includes("Solo lectura")).toBe(readOnly);
  expect(markup.includes(">Añadir</button>")).toBe(canWrite);
  expect(markup.includes('aria-label="Editar Perú"')).toBe(canWrite);
  expect(markup.includes('aria-label="Eliminar Perú"')).toBe(canDelete);
});

test("distinguishes invalid types, empty rows and failed reads", async () => {
  await expect(page("desconocido")).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  expect(listCatalogItems).not.toHaveBeenCalled();
  vi.mocked(listCatalogItems).mockResolvedValueOnce([]).mockRejectedValueOnce(new Error());
  expect(await html("paises")).toContain("Este catálogo está vacío");
  expect(await html("paises")).toMatch(/No se pudo cargar esta sección[\s\S]*Reintentar/);
});

test("sends catalog creation and editing fields to the server action", async () => {
  vi.mocked(upsertCatalogItemAction).mockResolvedValue({ id: "to" });
  const form = new FormData();
  form.set("name", " Visita ");
  form.set("body", "Recorrido");
  form.set("amount", "0.00");
  await saveCatalog("tour", null, form);
  expect(upsertCatalogItemAction).toHaveBeenLastCalledWith("tour", null, { name: "Visita", body: "Recorrido", amount: "0.00" });
  form.set("amount", "");
  await saveCatalog("tour", "to", form);
  expect(upsertCatalogItemAction).toHaveBeenLastCalledWith("tour", "to", { name: "Visita", body: "Recorrido", amount: null });
});

test.each([
  ["validation", false, "Revisa los campos indicados antes de guardar"],
  ["conflict", false, "Los datos cambiaron. Revisa la versión actual antes de guardar"],
  ["conflict", true, "Este elemento está en uso. Quita sus referencias antes de eliminarlo"],
] as const)("announces %s with the message for the operation", (code, removing, message) => {
  expect(renderToStaticMarkup(<CatalogAlert code={code} removing={removing} />)).toContain(`role="alert" class="text-cms-danger">${message}`);
});
