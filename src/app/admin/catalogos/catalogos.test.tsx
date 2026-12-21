import { renderToReadableStream } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listCatalogItems, type CatalogKind } from "../../../lib/content/catalogs";
import { getContentSettings } from "../../../lib/content/settings";
import { listBookingItems } from "../../../lib/operations/booking-lists";
import { listBannerMediaOptions } from "../../../lib/media/banners";
import { byName, findAll, mountHooks, queryByName, textOf } from "../../../components/programs/detail/hook-harness";
import { MediaPicker } from "../_picker/media-picker";
import { queuedTransitions } from "../_picker/queued-transitions";
import { ConfirmDelete } from "../_ui/confirm-delete";
import { useToast } from "../_ui/toast";
import { BookingCatalog, CatalogEditor, ItemForm, saveCatalog, SimpleCatalogList } from "./_catalogos/editor";
import CatalogPage from "./[tipo]/page";
import { mergeBookingListItemsAction, renameBookingListItemAction, upsertCatalogItemAction } from "./actions";

const refresh = vi.fn();
const toast = vi.fn();
vi.mock("react", { spy: true });
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/catalogs", () => ({ listCatalogItems: vi.fn() }));
vi.mock("../../../lib/operations/booking-lists", () => ({ listBookingItems: vi.fn() }));
vi.mock("../../../lib/media/storage", () => ({ publicMediaUrl: (key: string) => "https://media.test/" + key }));
vi.mock("../../../lib/media/banners", () => ({ listBannerMediaOptions: vi.fn() }));
vi.mock("../../../lib/media/picker-actions", () => ({ listPickerMediaAction: vi.fn() }));
vi.mock("../../../lib/content/settings", () => ({ getContentSettings: vi.fn() }));
vi.mock("../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("./actions", () => ({ renameBookingListItemAction: vi.fn(), mergeBookingListItemsAction: vi.fn(), upsertCatalogItemAction: vi.fn(), updateContentSettingsAction: vi.fn() }));
vi.mock("../programas/actions", () => ({ previewDelete: vi.fn(), confirmDelete: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ refresh }),
}));

const rows: Record<CatalogKind, object[]> = {
  country: [{ id: "pa", name: "Perú", iso2: "PE", flagKey: null, cities: ["Cusco", "Arequipa"] }],
  airline: [
    { id: "ae", name: "Aerolínea", iata: "L8", color: "#142536", logoKey: "aerolineas/logo.webp", logoBg: "#abcdef" },
    { id: "ae2", name: "Aire Norte", iata: "XN", color: "#123456", logoKey: null, logoBg: "#fedcba" },
  ],
  tour: [{ id: "to", name: "Visita", body: "Recorrido", amount: "45.00", city: "Cusco", mediaAssetId: "img" }],
  zone: [{ id: "zo", name: "Sudamérica" }, { id: "z2", name: "Asia" }],
  hotelCategory: [{ id: "ho", name: "Superior" }],
  origin: [{ id: "or", name: "Lima" }], cruiseLine: [{ id: "na", name: "Pacífico" }],
};
const html = async (tipo: string, role: Awaited<ReturnType<typeof verifySession>>["role"] = "marketing") => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  return new Response(await renderToReadableStream(await CatalogPage({ params: Promise.resolve({ tipo }) }))).text();
};
let settle: () => Promise<void>;

beforeEach(() => {
  vi.mocked(listCatalogItems).mockImplementation(async (kind) => rows[kind] as never);
  vi.mocked(listBannerMediaOptions).mockResolvedValue([{ id: "img", title: "Foto", folder: "tours_opcionales", kind: "image", url: "https://media.test/img.webp", alt: "", width: 1, height: 1 }]);
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
});
afterEach(() => vi.resetAllMocks());

test.each([
  ["paises", "Países y Ciudades", ["Perú", "PE", "/flags/pe.svg", "Cusco", "Arequipa"]],
  ["aerolineas", "Aerolíneas", ["L8", "background-color:#abcdef", "background-color:#142536", "logo.webp"]],
  ["tours-opcionales", "Tours Opcionales", ["Visita", "Recorrido", "USD 45", "Cusco", "https://media.test/img.webp"]],
  ["destinos", "Zonas", ["Sudamérica", "Asia"]],
  ["zonas", "Zonas", ["Sudamérica", "Asia"]],
  ["origenes", "Orígenes", ["Lima"]],
  ["navieras", "Navieras", ["Pacífico"]],
  ["categorias-de-hotel", "Categorías de hotel", ["Superior"]],
] as const)("renders %s in the prototype tabs with counts", async (slug, tab, details) => {
  const markup = await html(slug);
  for (const text of ["Datos Reutilizables del Panel", "Catálogos Maestros", ...details]) expect(markup).toContain(text);
  expect(markup).toMatch(new RegExp(`aria-current="page"[^>]*>.*?<span>${tab}</span>`));
  expect(markup).toMatch(/<span>Zonas<\/span><span[^>]*><span class="sr-only">\(<\/span>2</);
  expect(markup).toMatch(/^<main class="grid gap-5 p-4 pb-12 sm:p-6">/);
  expect(markup).not.toContain("bg-white/20");
  expect(markup).toContain("group-aria-[current=page]:bg-mt-blue-dark");
  expect(listCatalogItems).toHaveBeenCalledTimes(7);
  expect(listBannerMediaOptions).toHaveBeenCalledTimes(slug === "tours-opcionales" ? 1 : 0);
});

test.each([
  ["marketing", false, false], ["ventas", false, false], ["reservas", false, false], ["producto", true, false], ["administrador", true, true],
] as const)("R2 %s sees only the catalog controls it may use", async (role, canWrite, canDelete) => {
  for (const slug of ["paises", "destinos"]) {
    const markup = await html(slug, role);
    expect(markup.includes("Solo lectura")).toBe(!canWrite);
    expect(markup.includes(slug === "paises" ? "Nuevo país" : 'aria-label="Nombre de zona"')).toBe(canWrite);
    expect(markup.includes(slug === "paises" ? 'aria-label="Editar Perú"' : 'aria-label="Editar Sudamérica"')).toBe(canWrite);
    expect(markup.includes(slug === "paises" ? 'aria-label="Eliminar Perú"' : 'aria-label="Eliminar Sudamérica (zona)"')).toBe(canDelete);
    if (slug === "paises") expect(markup.includes('aria-label="Quitar Cusco de Perú"')).toBe(canWrite);
  }
});

test.each(["administrador", "producto", "marketing", "reservas", "ventas"] as const)("008 redirects the legacy URL before loading data for %s", async (role) => {
  await expect(html("configuracion", role)).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/administracion;") });
  expect(getContentSettings).not.toHaveBeenCalled();
  expect(listCatalogItems).not.toHaveBeenCalled();
  expect(await html("paises", role)).not.toContain("/catalogos/configuracion");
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

test("previews the country and explains missing, malformed and unavailable flags", () => {
  hooks();
  const ui = mountHooks(ItemForm, { kind: "country", item: null, images: {}, inline: true, title: "Nuevo país", onDone: vi.fn() },
    undefined, ["Fields", "TitlePreview", "CountryName"]);
  const type = (name: string, value: string) => ui.act(() =>
    (findAll(ui.tree, (node) => node.props.name === name)[0].props.onChange as (event: object) => void)({ currentTarget: { value } }));
  expect(textOf(ui.tree)).toContain("Añade el código");
  type("name", "COSTA RICA");
  expect(textOf(ui.tree)).toContain("Se guardará como Costa Rica");
  type("iso2", "p1");
  expect(textOf(ui.tree)).toContain("dos letras");
  type("iso2", "zz");
  expect(textOf(ui.tree)).toContain("Sin bandera disponible");
  type("iso2", "cr");
  expect(findAll(ui.tree, (node) => node.props.src === "/flags/cr.svg")).toHaveLength(1);
});

test("airline cards use the same square for a logo or the IATA code in brand colours", async () => {
  const markup = (await html("aerolineas")).replace(/<!-- -->/g, "");
  expect(markup).toMatch(/<span[^>]*size-12[^>]*background-color:#abcdef[^>]*><img[^>]*logo\.webp/);
  expect(markup).toMatch(/<span[^>]*size-12[^>]*background-color:#fedcba;color:#123456[^>]*>XN<\/span>/);
  expect(markup).toMatch(/<h3[^>]*>Aire Norte<\/h3><p[^>]*><span>IATA XN/);
});

test("changes and clears the airline logo through its dedicated picker", () => {
  hooks();
  const ui = mountHooks(ItemForm, { kind: "airline", item: { id: "x", name: "Aire", logoUrl: "https://media.test/a.webp" },
    images: {}, title: "Editar", onDone: vi.fn() }, undefined, ["Fields"]);
  const logo = () => findAll(ui.tree, (node) => node.props.name === "logoAssetId")[0]?.props.value;
  expect(logo()).toBeUndefined();
  ui.act(() => (byName(ui.tree, "Cambiar logo", "button").props.onClick as () => void)());
  const picker = findAll(ui.tree, (node) => node.type === MediaPicker)[0];
  expect(picker.props.context).toBe("aerolineas");
  ui.act(() => (picker.props.onSelect as (image: object) => void)({ id: "nuevo", url: "https://media.test/b.webp" }));
  expect(logo()).toBe("nuevo");
  ui.act(() => (byName(ui.tree, "Quitar logo", "button").props.onClick as () => void)());
  expect(logo()).toBe("");
  expect(byName(ui.tree, "Añadir logo", "button")).toBeDefined();
});

const entries = [{ id: "a", name: "VIAJES SOL" }, { id: "b", name: "SOL VIAJES" }];
test.each([
  ["agencias", "agency", "administrador", true], ["asesores", "advisor", "producto", true],
  ["agencias", "agency", "marketing", false], ["asesores", "advisor", "ventas", false], ["agencias", "agency", "reservas", false],
] as const)("029 R8 %s is visible with the controls permitted for %s / %s", async (slug, kind, role, writable) => {
  vi.mocked(listBookingItems).mockResolvedValue(entries);
  const markup = await html(slug, role);
  expect(listBookingItems).toHaveBeenCalledExactlyOnceWith(kind);
  for (const title of ["Agencias", "Asesores"]) expect(markup).toContain(`<span>${title}</span>`);
  expect(markup).toContain("VIAJES SOL");
  expect(markup.includes("Solo lectura")).toBe(!writable);
  for (const action of ["Renombrar", "Unir"]) expect(markup.includes(`aria-label="${action} VIAJES SOL"`)).toBe(writable);
});

test("029 R8 shows both new links from the existing catalogs and handles failed list reads", async () => {
  const markup = await html("paises");
  expect(markup).toContain("/admin/catalogos/agencias");
  expect(markup).toContain("/admin/catalogos/asesores");
  expect(listBookingItems).not.toHaveBeenCalled();
  vi.mocked(listBookingItems).mockRejectedValue(new Error("db"));
  expect(await html("asesores")).toContain("No se pudo cargar esta sección.");
});

function openBookingCatalog(action: "Renombrar" | "Unir") {
  hooks();
  const ui = mountHooks(BookingCatalog, { kind: "agency", title: "Agencias", items: entries, canWrite: true }, undefined, ["Alert"]);
  ui.act(() => (byName(ui.tree, `${action} VIAJES SOL`, "button").props.onClick as () => void)());
  const control = () => findAll(ui.tree, (element) => element.type === (action === "Unir" ? "select" : "input"))[0];
  return {
    ui, control,
    change: (value: string) => ui.act(() => (control().props.onChange as (event: object) => void)({ currentTarget: { value } })),
    submit: async () => {
      const [form] = findAll(ui.tree, (element) => element.type === "form");
      ui.act(() => (form.props.onSubmit as (event: object) => void)({ preventDefault: vi.fn() }));
      await settle();
      return ui.render();
    },
  };
}

test("029 R8 preserves a rejected rename and displays the canonical name on success", async () => {
  vi.mocked(renameBookingListItemAction).mockResolvedValueOnce({ error: "validation" })
    .mockResolvedValueOnce({ item: { id: "a", name: "SOL NORTE" } });
  const { control, change, submit } = openBookingCatalog("Renombrar");
  change("Sol Viajes");
  expect(textOf(await submit())).toContain("El nombre o código no puede repetirse.");
  expect(control().props.value).toBe("Sol Viajes");
  expect(refresh).not.toHaveBeenCalled();
  change("Sol norte");
  const result = await submit();
  expect(renameBookingListItemAction).toHaveBeenLastCalledWith("agency", "a", "Sol norte");
  expect(byName(result, "Renombrar SOL NORTE", "button")).toBeDefined();
  expect(refresh).toHaveBeenCalledOnce();
});

test.each([["conflict", "cambi"], ["forbidden", "rol"]] as const)("029 R8 confirms a distinct destination and retains it on %s", async (error, copy) => {
  vi.mocked(mergeBookingListItemsAction).mockResolvedValueOnce({ error })
    .mockResolvedValueOnce({ item: { id: "b", name: "SOL VIAJES PERÚ" } });
  const { ui, control, change, submit } = openBookingCatalog("Unir");
  expect(findAll(control(), (element) => element.type === "option").map(({ props }) => props.value)).toEqual(["", "b"]);
  change("b");
  expect(textOf(ui.tree)).toMatch(/reservas de VIAJES SOL pasarán a SOL VIAJES/);
  expect(mergeBookingListItemsAction).not.toHaveBeenCalled();
  expect(textOf(await submit())).toContain(copy);
  expect(control().props.value).toBe("b");
  const result = await submit();
  expect(mergeBookingListItemsAction).toHaveBeenLastCalledWith("agency", "a", "b");
  expect(textOf(result)).not.toContain("VIAJES SOL");
  expect(byName(result, "Renombrar SOL VIAJES PERÚ", "button")).toBeDefined();
  expect(refresh).toHaveBeenCalledOnce();
});
