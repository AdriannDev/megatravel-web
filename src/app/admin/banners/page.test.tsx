import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listBannersForAdmin } from "../../../lib/media/banners";
import { byName, findAll, mountHooks, queryByName } from "../../../components/programs/detail/hook-harness";
import { MediaPicker } from "../_picker/media-picker";
import { queuedTransitions } from "../_picker/queued-transitions";
import { ConfirmDelete } from "../_ui/confirm-delete";
import { useToast } from "../_ui/toast";
import BannerForm, { type Banner, type BannerFields } from "./_banners/banner-form";
import BannersManager from "./_banners/banners-manager";
import { createBannerAction, reorderBannersAction, setBannerStateAction, updateBannerAction } from "./actions";
import BannersPage from "./page";

const refresh = vi.fn();
const toast = vi.fn();
vi.mock("react", { spy: true });
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/media/banners", () => ({ listBannersForAdmin: vi.fn() }));
vi.mock("../../../lib/media/picker-actions", () => ({ listPickerMediaAction: vi.fn() }));
vi.mock("../programas/actions", () => ({ confirmDelete: vi.fn(), previewDelete: vi.fn() }));
vi.mock("../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("./actions", () => ({ createBannerAction: vi.fn(), reorderBannersAction: vi.fn(), setBannerStateAction: vi.fn(), updateBannerAction: vi.fn() }));

const fields = { slot: "fin_catalogo_contador", alt: "Verano", title: null, subtitle: null, eyebrow: "Ofertas", buttonLabel: "Reserva",
  countdownEnabled: true, countdownEndsAt: "2027-01-01T10:00", startsOn: null, endsOn: "2027-01-01", linkUrl: null, mediaAssetId: "image",
  mobileMediaAssetId: null, popupDelaySeconds: null, popupFormat: null, popupFrequency: null, popupKind: null, slides: [], position: 1 } satisfies BannerFields;
const banner: Banner = { ...fields, countdownEndsAt: "2027-01-01T10:00:00.000", id: "banner", version: 3, state: "borrador", position: 1,
  mobileMediaAssetId: null, updatedAt: new Date(0), media: { kind: "image", url: "https://media.test/v.webp", alt: "", width: 1, height: 1 }, mobileMedia: null, slides: [] };
const second: Banner = { ...banner, id: "second", alt: "Invierno", position: 2, state: "publicado" };
const hero: Banner = { ...banner, id: "hero", alt: "Portada", slot: "hero", countdownEnabled: false };
let settle: () => Promise<void>;

beforeEach(() => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(listBannersForAdmin).mockResolvedValue([banner, second, hero]);
});
afterEach(() => vi.resetAllMocks());

async function markup(role: Awaited<ReturnType<typeof verifySession>>["role"]) {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  return renderToStaticMarkup(await BannersPage());
}

test.each([
  ["administrador", true, true], ["producto", true, false], ["marketing", true, false], ["reservas", false, false], ["ventas", false, false],
] as const)("R2 %s sees the prototype cards with its controls", async (role, canWrite, canDelete) => {
  const html = await markup(role);
  expect(html).toMatch(/^<main class="grid gap-5 p-4 pb-12 sm:p-6">/);
  for (const text of ["Banners y popups de portada", "bloqueosmegatravel.pe", "Banner con contador", "Contador activo", "Orden #2", "Verano", "Invierno"]) {
    expect(html).toContain(text);
  }
  expect(html).toMatch(/aria-pressed="true"[^>]*>Todos</);
  expect(html.includes("Solo lectura")).toBe(!canWrite);
  expect(html.includes("Nuevo Banner")).toBe(canWrite);
  expect(html.includes('aria-label="Editar Verano"')).toBe(canWrite);
  expect(html.includes('aria-label="Subir Invierno"')).toBe(canWrite);
  expect(html.includes('aria-label="Visibilidad de Invierno: publicado"')).toBe(canWrite);
  expect(html.includes('aria-label="Eliminar Verano"')).toBe(canDelete);
  if (!canWrite) expect(html).toMatch(/Oculto[\s\S]*Publicado/);
});

test("shows a retry when the banners cannot load", async () => {
  vi.mocked(listBannersForAdmin).mockRejectedValueOnce(new Error("db"));
  const html = await markup("marketing");
  expect(html).toContain("No se pudo cargar esta sección.");
  expect(html).toContain("Reintentar");
});

function manager(canDelete = false) {
  settle = queuedTransitions();
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  return mountHooks(BannersManager, { banners: [banner, second, hero], canWrite: true, canDelete });
}
const click = (harness: ReturnType<typeof manager>, name: string | RegExp) => harness.act(() => (byName(harness.tree, name, "button").props.onClick as () => void)());
const form = (harness: ReturnType<typeof manager>) => findAll(harness.tree, (element) => element.type === BannerForm)[0]?.props;

test("C11 filters by slot and toggles Publicado/Oculto as publish or retire with the version", async () => {
  const harness = manager();
  click(harness, "Banner hero");
  expect(queryByName(harness.tree, "Editar Verano")).toBeUndefined();
  expect(byName(harness.tree, "Editar Portada")).toBeTruthy();
  click(harness, "Todos");
  vi.mocked(setBannerStateAction).mockResolvedValue({ id: "x", state: "publicado", version: 4 });
  click(harness, "Visibilidad de Verano: oculto");
  await settle();
  expect(setBannerStateAction).toHaveBeenLastCalledWith({ id: "banner", version: 3, state: "publicado" });
  click(harness, "Visibilidad de Invierno: publicado");
  await settle();
  expect(setBannerStateAction).toHaveBeenLastCalledWith({ id: "second", version: 3, state: "retirado" });
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("moves a banner inside its slot with every version", async () => {
  vi.mocked(reorderBannersAction).mockResolvedValue({ updated: 2 });
  const harness = manager();
  expect(byName(harness.tree, "Subir Verano").props.disabled).toBe(true);
  click(harness, "Bajar Verano");
  await settle();
  expect(reorderBannersAction).toHaveBeenCalledExactlyOnceWith({ slot: "fin_catalogo_contador",
    items: [{ id: "second", version: 3, position: 1 }, { id: "banner", version: 3, position: 2 }] });
});

test("creates in the next position and publishes when «Mostrar» is checked; edits keep the version", async () => {
  vi.mocked(createBannerAction).mockResolvedValue({ id: "new", version: 1 });
  vi.mocked(updateBannerAction).mockResolvedValue({ id: "banner", version: 4 });
  vi.mocked(setBannerStateAction).mockResolvedValue({ id: "new", state: "publicado", version: 2 });
  const harness = manager();
  click(harness, /Nuevo Banner/);
  expect((form(harness)?.positionFor as (slot: string) => number)("fin_catalogo_contador")).toBe(3);
  harness.act(() => (form(harness)?.onSave as (data: BannerFields, publish: boolean) => void)({ ...fields, position: 3 }, true));
  await settle();
  harness.render();
  expect(createBannerAction).toHaveBeenCalledExactlyOnceWith({ ...fields, position: 3 });
  expect(setBannerStateAction).toHaveBeenCalledExactlyOnceWith({ id: "new", version: 1, state: "publicado" });
  expect(toast).toHaveBeenCalledWith("Banner creado");
  expect(form(harness)).toBeUndefined();

  click(harness, "Editar Verano");
  harness.act(() => (form(harness)?.onSave as (data: BannerFields, publish: boolean) => void)(fields, false));
  await settle();
  expect(updateBannerAction).toHaveBeenCalledExactlyOnceWith({ ...fields, id: "banner", version: 3 });
  expect(setBannerStateAction).toHaveBeenCalledOnce();
});

test("C15 a stale version is a toast and a refresh; a validation error stays in the panel", async () => {
  vi.mocked(updateBannerAction).mockResolvedValueOnce({ error: "validation" }).mockResolvedValueOnce({ error: "conflict" });
  const harness = manager();
  click(harness, "Editar Verano");
  harness.act(() => (form(harness)?.onSave as (data: BannerFields, publish: boolean) => void)(fields, false));
  await settle();
  harness.render();
  expect(form(harness)?.error).toBe("Revisa los datos ingresados.");
  harness.act(() => (form(harness)?.onSave as (data: BannerFields, publish: boolean) => void)(fields, false));
  await settle();
  harness.render();
  expect(toast).toHaveBeenCalledWith("Los datos cambiaron. Se cargó la versión actual.", "warning");
  expect(form(harness)).toBeUndefined();
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("C8 only the Administrador deletes, through the two-step ConfirmDelete", () => {
  const harness = manager(true);
  click(harness, "Eliminar Verano");
  const dialog = findAll(harness.tree, (element) => element.type === ConfirmDelete)[0];
  expect(dialog.props.title).toBe("Eliminar Verano");
});

test("B6 and R7 the side panel counts down in Lima time and picks images from the banners library", () => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  const harness = mountHooks(BannerForm, { banner, positionFor: () => 9, pending: false, error: "", onSave: vi.fn(), onCancel: vi.fn() }, undefined, ["ImageField"]);
  const options = findAll(harness.tree, (element) => element.type === "option").map((element) => element.props.value);
  expect(options).toEqual(expect.arrayContaining(["hero", "fin_catalogo", "fin_catalogo_contador", "rompetrafico", "popup"]));
  const countdown = findAll(harness.tree, (element) => element.props.name === "countdownEndsAt")[0];
  expect(countdown.props.defaultValue).toBe("2027-01-01T10:00");
  expect(countdown.props.label).toBe("Fin del contador (hora de Lima)");
  const hidden = () => findAll(harness.tree, (element) => element.props.name === "mediaAssetId")[0].props.value;
  expect(hidden()).toBe("image");
  click(harness as ReturnType<typeof manager>, "Cambiar imagen de escritorio");
  const picker = findAll(harness.tree, (element) => element.type === MediaPicker)[0];
  expect(picker.props.context).toBe("banners");
  expect(picker.props.videos).toBe(true);
  harness.act(() => (picker.props.onSelect as (image: object) => void)({ id: "otra", title: "Otra", url: null }));
  expect(hidden()).toBe("otra");
  harness.act(() => (picker.props.onClose as () => void)());
  click(harness as ReturnType<typeof manager>, "Elegir imagen para móvil");
  expect(findAll(harness.tree, (element) => element.type === MediaPicker)[0].props.videos).toBe(false);
});

test("spec 005 an existing video stays as main media and shows as «Video»", () => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  const withVideo = { ...banner, slot: "hero", media: { kind: "video", url: "https://video.test/v", alt: "", width: null, height: null } } as Banner;
  const harness = mountHooks(BannerForm, { banner: withVideo, positionFor: () => 1, pending: false, error: "", onSave: vi.fn(), onCancel: vi.fn() }, undefined, ["ImageField"]);
  expect(findAll(harness.tree, (element) => element.props.name === "mediaAssetId")[0].props.value).toBe("image");
  expect(findAll(harness.tree, (element) => element.props.fallbackLabel === "Video")).toHaveLength(1);
  expect(renderToStaticMarkup(harness.tree)).toMatch(/Imagen para móvil.*opcional.*760 px/);
});
