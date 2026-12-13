import { renderToReadableStream } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listCatalogItems, type CatalogKind } from "../../../lib/content/catalogs";
import { getContentSettings } from "../../../lib/content/settings";
import { listBannerMediaOptions } from "../../../lib/media/banners";
import { byName, findAll, mountHooks, queryByName } from "../../../components/programs/detail/hook-harness";
import { MediaPicker } from "../_picker/media-picker";
import { queuedTransitions } from "../_picker/queued-transitions";
import { ConfirmDelete } from "../_ui/confirm-delete";
import { useToast } from "../_ui/toast";
import { CatalogEditor, flagOf, ItemForm, saveCatalog, SimpleCatalogList } from "./_catalogos/editor";
import CatalogPage from "./[tipo]/page";
import { upsertCatalogItemAction } from "./actions";

const refresh = vi.fn();
const toast = vi.fn();
vi.mock("react", { spy: true });
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/catalogs", () => ({ listCatalogItems: vi.fn() }));
vi.mock("../../../lib/media/banners", () => ({ listBannerMediaOptions: vi.fn() }));
vi.mock("../../../lib/media/picker-actions", () => ({ listPickerMediaAction: vi.fn() }));
vi.mock("../../../lib/content/settings", () => ({ getContentSettings: vi.fn() }));
vi.mock("../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("./actions", () => ({ upsertCatalogItemAction: vi.fn(), updateContentSettingsAction: vi.fn() }));
vi.mock("../programas/actions", () => ({ previewDelete: vi.fn(), confirmDelete: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ refresh }),
}));

const rows: Record<CatalogKind, object[]> = {
  country: [{ id: "pa", name: "Perú", iso2: "PE", flagKey: null, cities: ["Cusco", "Arequipa"] }],
  airline: [{ id: "ae", name: "Aerolínea", iata: "L8", color: "#142536", logoKey: null, logoBg: "#abcdef" }],
  tour: [{ id: "to", name: "Visita", body: "Recorrido", amount: "45.00", city: "Cusco", mediaAssetId: "img" }],
  destination: [{ id: "de", name: "Europa" }], zone: [{ id: "zo", name: "Sudamérica" }, { id: "z2", name: "Asia" }],
  hotelCategory: [{ id: "ho", name: "Superior" }], category: [{ id: "ca", name: "Aventura" }],
  origin: [{ id: "or", name: "Lima" }], cruiseLine: [{ id: "na", name: "Pacífico" }],
};
const settings = { contactLabel: "Escríbenos", legalNotice: "Aviso", generalTermsUrl: null, defaultConditions: ["Uno"], defaultHotelNotes: [],
  defaultRateNotes: [], defaultSupplementNotes: [] };
const html = async (tipo: string, role: Awaited<ReturnType<typeof verifySession>>["role"] = "marketing") => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  return new Response(await renderToReadableStream(await CatalogPage({ params: Promise.resolve({ tipo }) }))).text();
};
let settle: () => Promise<void>;

beforeEach(() => {
  vi.mocked(listCatalogItems).mockImplementation(async (kind) => rows[kind] as never);
  vi.mocked(listBannerMediaOptions).mockResolvedValue([{ id: "img", title: "Foto", folder: "tours_opcionales", kind: "image", url: "https://media.test/img.webp", alt: "", width: 1, height: 1 }]);
  vi.mocked(getContentSettings).mockResolvedValue(settings as never);
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
});
afterEach(() => vi.resetAllMocks());

test.each([
  ["paises", "Países y Ciudades", ["Perú", "PE", "🇵🇪", "Cusco", "Arequipa"]],
  ["aerolineas", "Aerolíneas", ["L8", "background-color:#abcdef", "color:#142536"]],
  ["tours-opcionales", "Tours Opcionales", ["Visita", "Recorrido", "USD 45", "Cusco", "https://media.test/img.webp"]],
  ["destinos", "Destinos y Zonas", ["Europa", "Sudamérica", "Asia"]],
  ["zonas", "Destinos y Zonas", ["Europa", "Sudamérica"]],
  ["origenes", "Orígenes", ["Lima"]],
  ["navieras", "Navieras", ["Pacífico"]],
  ["categorias-de-hotel", "Categorías de hotel", ["Superior"]],
  ["categorias", "Categorías", ["Aventura"]],
] as const)("renders %s in the prototype tabs with counts", async (slug, tab, details) => {
  const markup = await html(slug);
  for (const text of ["Datos Reutilizables del CMS", "Catálogos Maestros", ...details]) expect(markup).toContain(text);
  expect(markup).toMatch(new RegExp(`aria-current="page"[^>]*>.*?<span>${tab}</span>`));
  expect(markup).toMatch(/<span>Destinos y Zonas<\/span><span[^>]*><span class="sr-only">\(<\/span>3</);
  expect(markup).toMatch(/^<main class="grid gap-5 p-4 pb-12 sm:p-6">/);
  expect(markup).not.toContain("bg-white/20");
  expect(markup).toContain("group-aria-[current=page]:bg-mt-blue-dark");
  expect(listCatalogItems).toHaveBeenCalledTimes(9);
  expect(listBannerMediaOptions).toHaveBeenCalledTimes(slug === "tours-opcionales" ? 1 : 0);
});

test.each([
  ["marketing", false, false], ["ventas", false, false], ["reservas", false, false], ["producto", true, false], ["administrador", true, true],
] as const)("R2 %s sees only the catalog controls it may use", async (role, canWrite, canDelete) => {
  for (const slug of ["paises", "destinos"]) {
    const markup = await html(slug, role);
    expect(markup.includes("Solo lectura")).toBe(!canWrite);
    expect(markup.includes(slug === "paises" ? "Nuevo país" : 'aria-label="Nombre de destino"')).toBe(canWrite);
    expect(markup.includes(slug === "paises" ? 'aria-label="Editar Perú"' : 'aria-label="Editar Europa"')).toBe(canWrite);
    expect(markup.includes(slug === "paises" ? 'aria-label="Eliminar Perú"' : 'aria-label="Eliminar Europa (destino)"')).toBe(canDelete);
    if (slug === "paises") expect(markup.includes('aria-label="Quitar Cusco de Perú"')).toBe(canWrite);
  }
});

test("C12 Configuración keeps its texts without «Vigencia de cupos» and is read-only except for the Administrador", async () => {
  const readOnly = await html("configuracion", "producto");
  expect(readOnly).toContain("Escríbenos");
  expect(readOnly).toContain("Solo lectura");
  expect(readOnly).not.toContain("<textarea");
  const editable = await html("configuracion", "administrador");
  expect(editable).toContain('name="legalNotice"');
  expect(editable).not.toMatch(/vigencia/i);
});

test("distinguishes unknown types and failed reads", async () => {
  await expect(html("otro")).rejects.toThrow();
  vi.mocked(listCatalogItems).mockRejectedValue(new Error("db"));
  expect(await html("paises")).toContain("No se pudo cargar esta sección.");
});

test("sends the fields of each catalog to the server action", async () => {
  vi.mocked(upsertCatalogItemAction).mockResolvedValue({ id: "x" } as never);
  const form = new FormData();
  for (const [key, value] of Object.entries({ name: " Chile ", iso2: "cl", iata: "la", color: "#111111", logoBg: "", body: "Texto", amount: "10.5", city: "", mediaAssetId: "img" })) form.set(key, value);
  await saveCatalog("country", null, form, { cities: [] });
  await saveCatalog("airline", "ae", form);
  await saveCatalog("tour", "to", form);
  await saveCatalog("zone", "zo", form);
  expect(vi.mocked(upsertCatalogItemAction).mock.calls).toEqual([
    ["country", null, { name: "Chile", iso2: "CL", cities: [] }],
    ["airline", "ae", { name: "Chile", iata: "LA", color: "#111111", logoBg: null }],
    ["tour", "to", { name: "Chile", body: "Texto", amount: "10.5", city: null, mediaAssetId: "img" }],
    ["zone", "zo", { name: "Chile" }],
  ]);
});

function hooks() {
  settle = queuedTransitions();
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
}
const country = rows.country[0] as { id: string; name: string; iso2: string; cities: string[] };

test("adds and removes cities of a country as chips through `cities`", async () => {
  hooks();
  vi.mocked(upsertCatalogItemAction).mockResolvedValue({ id: "pa" } as never);
  const harness = mountHooks(CatalogEditor, { kind: "country", label: "Países", items: [country], images: {}, canWrite: true, canDelete: false },
    undefined, ["Cards", "Cities", "Chip", "CardActions", "Alert"]);
  harness.act(() => (byName(harness.tree, "Quitar Cusco de Perú").props.onClick as () => void)());
  await settle();
  expect(upsertCatalogItemAction).toHaveBeenLastCalledWith("country", "pa", { name: "Perú", iso2: "PE", cities: ["Arequipa"] });
  const input = findAll(harness.tree, (element) => element.props["aria-label"] === "Ciudad de Perú")[0];
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { value: " Puno " } }));
  const form = findAll(harness.tree, (element) => element.type === "form" && String(element.props.className ?? "").includes("flex-wrap"))[0];
  harness.act(() => (form.props.onSubmit as (event: object) => void)({ preventDefault: vi.fn() }));
  await settle();
  expect(upsertCatalogItemAction).toHaveBeenLastCalledWith("country", "pa", { name: "Perú", iso2: "PE", cities: ["Cusco", "Arequipa", "Puno"] });
  expect(toast).toHaveBeenLastCalledWith("Puno añadida");
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("C8 deletes only through ConfirmDelete and a conflict while saving is a toast and a refresh", async () => {
  hooks();
  vi.mocked(upsertCatalogItemAction).mockResolvedValue({ error: "conflict" });
  const harness = mountHooks(SimpleCatalogList, { kind: "zone", title: "Zonas", noun: "zona", items: rows.zone as never, images: {}, canWrite: true, canDelete: true },
    undefined, ["Chip", "Alert"]);
  harness.act(() => (byName(harness.tree, "Eliminar Asia (zona)").props.onClick as () => void)());
  expect(findAll(harness.tree, (element) => element.type === ConfirmDelete)[0].props.title).toBe("Eliminar Asia");
  const input = findAll(harness.tree, (element) => element.props["aria-label"] === "Nombre de zona")[0];
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { value: "Oceanía" } }));
  harness.act(() => (findAll(harness.tree, (element) => element.type === "form")[0].props.onSubmit as (event: object) => void)({ preventDefault: vi.fn() }));
  await settle();
  expect(upsertCatalogItemAction).toHaveBeenCalledExactlyOnceWith("zone", null, { name: "Oceanía" });
  expect(toast).toHaveBeenCalledWith("Los datos cambiaron. Se cargó la versión actual.", "warning");
  expect(refresh).toHaveBeenCalledOnce();
});

test("D2 and R7 a tour picks its image from the tours library", () => {
  hooks();
  const harness = mountHooks(ItemForm, { kind: "tour", item: rows.tour[0] as never, images: { img: "https://media.test/img.webp" }, title: "Editar Visita", onDone: vi.fn() },
    undefined, ["Fields"]);
  const hidden = () => findAll(harness.tree, (element) => element.props.name === "mediaAssetId")[0].props.value;
  expect(hidden()).toBe("img");
  harness.act(() => (byName(harness.tree, "Cambiar imagen", "button").props.onClick as () => void)());
  const picker = findAll(harness.tree, (element) => element.type === MediaPicker)[0];
  expect(picker.props.context).toBe("tours");
  harness.act(() => (picker.props.onSelect as (image: object) => void)({ id: "nueva", title: "Nueva", url: null }));
  expect(hidden()).toBe("nueva");
  harness.act(() => (byName(harness.tree, "Quitar imagen", "button").props.onClick as () => void)());
  expect(hidden()).toBe("");
  expect(queryByName(harness.tree, "Quitar imagen", "button")).toBeUndefined();
});

test("D4 computes the flag from the ISO code", () => {
  expect(flagOf("pe")).toBe("🇵🇪");
  expect(flagOf(null)).toBe("🏳️");
});
