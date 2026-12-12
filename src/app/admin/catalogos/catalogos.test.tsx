import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listBannerMediaOptions } from "../../../lib/media/banners";
import { getContentSettings } from "../../../lib/content/settings";
import { listCatalogItems } from "../../../lib/content/catalogs";
import { confirmDelete, previewDelete } from "../programas/actions";
import { CatalogAlert, removeCatalogItem, saveCatalog } from "./_catalogos/editor";
import CatalogPage from "./[tipo]/page";
import { upsertCatalogItemAction } from "./actions";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/catalogs", () => ({ listCatalogItems: vi.fn() }));
vi.mock("../../../lib/media/banners", () => ({ listBannerMediaOptions: vi.fn() }));
vi.mock("../../../lib/content/settings", () => ({ getContentSettings: vi.fn() }));
vi.mock("./actions", () => ({ upsertCatalogItemAction: vi.fn(), updateContentSettingsAction: vi.fn() }));
vi.mock("../programas/actions", () => ({ previewDelete: vi.fn(), confirmDelete: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ refresh: vi.fn() }),
}));

const country = { id: "pa", name: "Perú", iso2: "PE", flagKey: null, cities: ["Cusco", "Arequipa"] };
const page = (tipo: string) => CatalogPage({ params: Promise.resolve({ tipo }) });
const html = async (tipo: string) => new Response(await renderToReadableStream(await page(tipo))).text();

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(listCatalogItems).mockResolvedValue([country]);
  vi.mocked(listBannerMediaOptions).mockResolvedValue([]);
});

test.each([
  ["paises", "country", country, ["Perú", "PE", "Cusco", "Arequipa"]],
  ["aerolineas", "airline", { id: "ae", name: "Aerolínea", iata: "L8", color: "#142536", logoKey: null, logoBg: "#abcdef" }, ["L8", "background-color:#142536", "background-color:#abcdef"]],
  ["tours-opcionales", "tour", { id: "to", name: "Visita", body: "Recorrido", amount: "0.00", city: "Cusco", mediaAssetId: null }, ["Visita", "Recorrido", "0.00", "Cusco"]],
  ["destinos", "destination", { id: "de", name: "Europa" }, ["Europa"]],
  ["zonas", "zone", { id: "zo", name: "Sudamérica" }, ["Sudamérica"]],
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
  ["ventas", true, false, false],
  ["reservas", true, false, false],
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

test.each(["administrador", "producto", "marketing", "ventas", "reservas"] as const)(
  "restricts global settings writes for %s", async (role) => {
    vi.mocked(verifySession).mockResolvedValueOnce({ userId: "user", role });
    vi.mocked(getContentSettings).mockResolvedValueOnce({
      id: 1, timezone: "America/Lima", whatsapp: "", generalTermsUrl: "https://example.com/terminos",
      createdAt: new Date(0), updatedAt: new Date(0), createdBy: null, updatedBy: null,
      contactLabel: "Atención al cliente", legalNotice: "Aplican restricciones", defaultConditions: ["Consulta la vigencia"],
      defaultHotelNotes: ["Sujeto a disponibilidad"], defaultRateNotes: ["Precio referencial"], defaultSupplementNotes: ["Aplica por persona"],
    });
    const markup = await html("configuracion");
    for (const text of ["Atención al cliente", "Aplican restricciones", "Consulta la vigencia", "URL de términos generales", "https://example.com/terminos",
      "Sujeto a disponibilidad", "Precio referencial", "Aplica por persona"]) expect(markup).toContain(text);
    expect(markup.includes("Guardar cambios")).toBe(role === "administrador");
    expect(markup.match(/<input(?=[^>]*type="url")(?=[^>]*name="generalTermsUrl")[^>]*>/) !== null).toBe(role === "administrador");
    expect(markup.includes("Solo lectura")).toBe(role !== "administrador");
  },
);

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
  form.set("city", " Cusco ");
  form.set("mediaAssetId", "media-tour");
  await saveCatalog("tour", null, form);
  expect(upsertCatalogItemAction).toHaveBeenLastCalledWith("tour", null, { name: "Visita", body: "Recorrido", amount: "0.00", city: "Cusco", mediaAssetId: "media-tour" });
  form.set("amount", "");
  form.set("mediaAssetId", "");
  await saveCatalog("tour", "to", form);
  expect(upsertCatalogItemAction).toHaveBeenLastCalledWith("tour", "to", { name: "Visita", body: "Recorrido", amount: null, city: "Cusco", mediaAssetId: null });
});

test("shows the in-use alert from a deletion preview and leaves deletion unavailable", async () => {
  vi.mocked(previewDelete).mockResolvedValueOnce({ error: "conflict" });

  const preview = await removeCatalogItem("country", country.id);

  expect(preview).toMatchObject({ confirmation: null });
  if (!("error" in preview)) throw new Error("Expected a blocked deletion preview");
  expect(renderToStaticMarkup(<CatalogAlert {...preview.error} />)).toContain(
    'role="alert" class="text-cms-danger">Este elemento está en uso. Quita sus referencias antes de eliminarlo',
  );
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("country", country.id);
  expect(confirmDelete).not.toHaveBeenCalled();
});

test("uses the latest counts and token only after reconfirming a deletion conflict", async () => {
  const counts = { countries: 1 };
  const first = { counts, token: "first-token" };
  const latest = { counts, token: "latest-token" };
  vi.mocked(previewDelete).mockResolvedValueOnce(first).mockResolvedValueOnce(latest);
  vi.mocked(confirmDelete).mockResolvedValueOnce({ error: "conflict" }).mockResolvedValueOnce({ deleted: counts });

  expect(await removeCatalogItem("country", country.id)).toMatchObject({ confirmation: first });
  expect(confirmDelete).not.toHaveBeenCalled();
  const retry = await removeCatalogItem("country", country.id, first);
  if (!("confirmation" in retry) || !retry.confirmation) throw new Error("Expected a fresh deletion preview");
  expect(retry.confirmation).toEqual(latest);
  expect(renderToStaticMarkup(<CatalogAlert {...retry.error} />)).toContain(
    'role="alert" class="text-cms-danger">Los datos cambiaron. Revisa la versión actual antes de guardar',
  );
  expect(previewDelete).toHaveBeenCalledTimes(2);
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("country", country.id, { counts, token: first.token });

  expect(await removeCatalogItem("country", country.id, retry.confirmation)).toEqual({ deleted: true });
  expect(confirmDelete).toHaveBeenNthCalledWith(2, "country", country.id, { counts, token: latest.token });
});

test.each([
  ["validation", false, "Revisa los campos indicados antes de guardar"],
  ["conflict", false, "Los datos cambiaron. Revisa la versión actual antes de guardar"],
  ["conflict", true, "Este elemento está en uso. Quita sus referencias antes de eliminarlo"],
] as const)("announces %s with the message for the operation", (code, removing, message) => {
  expect(renderToStaticMarkup(<CatalogAlert code={code} removing={removing} />)).toContain(`role="alert" class="text-cms-danger">${message}`);
});
