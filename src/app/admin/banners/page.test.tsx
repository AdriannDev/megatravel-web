import { Children, isValidElement, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listBannerMediaOptions, listBannersForAdmin } from "../../../lib/media/banners";
import { confirmDelete, previewDelete } from "../programas/actions";
import BannerForm, { type Banner, type BannerFields } from "./_banners/banner-form";
import BannersManager from "./_banners/banners-manager";
import { createBannerAction, reorderBannersAction, setBannerStateAction, updateBannerAction } from "./actions";
import BannersPage from "./page";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/media/banners", () => ({ listBannersForAdmin: vi.fn(), listBannerMediaOptions: vi.fn() }));
vi.mock("../programas/actions", () => ({ confirmDelete: vi.fn(), previewDelete: vi.fn() }));
vi.mock("./actions", () => ({ createBannerAction: vi.fn(), reorderBannersAction: vi.fn(), setBannerStateAction: vi.fn(), updateBannerAction: vi.fn() }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useState: vi.fn(react.useState), useTransition: vi.fn(react.useTransition), useRef: vi.fn(() => ({ current: null })) };
});

const fields = { slot: "fin_catalogo_contador", alt: "Verano", title: null, subtitle: null, eyebrow: "Ofertas", buttonLabel: "Reserva",
  countdownEnabled: true, countdownEndsAt: null, startsOn: null, endsOn: "2027-01-01", linkUrl: null, mediaAssetId: "image",
  mobileMediaAssetId: "mobile", popupDelaySeconds: null, popupFormat: null, popupFrequency: null, popupKind: null, slides: [] } satisfies BannerFields;
const banner: Banner = { ...fields, countdownEndsAt: null, id: "banner", version: 3, state: "borrador", position: 1,
  updatedAt: new Date(0), media: null, mobileMedia: null, slides: [] };
async function page(role: Awaited<ReturnType<typeof verifySession>>["role"]) {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(listBannersForAdmin).mockResolvedValue([banner, { ...banner, id: "second", alt: "Invierno", position: 2 }]);
  vi.mocked(listBannerMediaOptions).mockResolvedValue([]);
  return BannersPage();
}
afterEach(() => vi.clearAllMocks());

test("requires alternative text and offers each prototype catalog position", () => {
  const html = renderToStaticMarkup(<BannerForm banner={null} options={[]} pending={false} error=""
    onUpload={vi.fn()} onSave={vi.fn()} onCancel={vi.fn()} />);
  expect(html).toMatch(/<input[^>]*required=""[^>]*name="alt"/);
  for (const slot of ["rompetrafico", "fin_catalogo", "fin_catalogo_contador", "popup"]) {
    expect(html).toContain(`value="${slot}"`);
  }
});

function elements(node: ReactNode): { type: unknown; props: Record<string, unknown> }[] {
  const children = Children.toArray(node).filter(isValidElement<{ children?: ReactNode }>);
  return children.flatMap((child) => [child, ...elements(child.props.children)]);
}

test.each(["ventas", "reservas"] as const)("%s solo lee y no carga el selector de medios", async (role) => {
  const html = renderToStaticMarkup(await page(role));
  expect(html).toContain("Verano");
  expect(html).toContain("Solo lectura");
  expect(html).not.toMatch(/<button|<select|<dialog/);
  expect(listBannerMediaOptions).not.toHaveBeenCalled();
});

test.each(["marketing", "producto", "administrador"] as const)("%s crea, edita, publica y reordena con sus versiones", async (role) => {
  const props = (await page(role)).props as ComponentProps<typeof BannersManager>;
  const state: unknown[] = [];
  let cursor = 0, action: unknown;
  vi.mocked(useTransition).mockReturnValue([false, (run) => { action = run(); }]);
  vi.mocked<(initial: unknown) => [unknown, (next: unknown) => void]>(useState).mockImplementation((initial) => {
    const index = cursor++;
    if (index === state.length) state.push(initial);
    return [state[index], (next) => { state[index] = next; }];
  });
  const tree = () => { cursor = 0; return elements(BannersManager(props)); };
  const button = (label: string) => tree().find(({ type, props }) => type === "button" && (props["aria-label"] ?? props.children) === label)?.props;
  const click = (label: string) => (button(label)?.onClick as (event: object) => void)({ currentTarget: { focus: vi.fn() } });
  const save = () => (tree().find(({ type }) => type === BannerForm)?.props.onSave as (data: BannerFields) => void)(fields);
  vi.mocked(createBannerAction).mockResolvedValue({ id: "new", version: 1 });
  vi.mocked(updateBannerAction).mockResolvedValue({ id: banner.id, version: 4 });
  vi.mocked(setBannerStateAction).mockResolvedValue({ id: banner.id, state: "publicado", version: 4 });
  vi.mocked(reorderBannersAction).mockResolvedValue({ updated: 2 });
  click("Crear banner"); save(); await action;
  expect(createBannerAction).toHaveBeenCalledExactlyOnceWith({ ...fields, position: 3 });
  click("Editar Verano"); save(); await action;
  expect(updateBannerAction).toHaveBeenCalledExactlyOnceWith({ ...fields, id: banner.id, version: 3, position: 1 });
  const change = tree().find(({ props }) => props["aria-label"] === "Estado de Verano")?.props.onChange as (event: object) => void;
  change({ currentTarget: { value: "publicado" } }); await action;
  expect(setBannerStateAction).toHaveBeenCalledExactlyOnceWith({ id: banner.id, version: 3, state: "publicado" });
  click("Bajar Verano"); await action;
  expect(reorderBannersAction).toHaveBeenCalledExactlyOnceWith({ slot: fields.slot,
    items: [{ id: "second", version: 3, position: 1 }, { id: banner.id, version: 3, position: 2 }] });
  expect(Boolean(button("Eliminar Verano"))).toBe(role === "administrador");
  if (role !== "administrador") return;
  const confirmation = { counts: { banners: 1, banner_slides: 3 }, token: "firmado" };
  vi.mocked(previewDelete).mockResolvedValue(confirmation);
  vi.mocked(confirmDelete).mockResolvedValueOnce({ error: "conflict" }).mockResolvedValueOnce({ deleted: confirmation.counts });
  click("Eliminar Verano"); await action;
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("banner", banner.id);
  expect(confirmDelete).not.toHaveBeenCalled();
  expect(tree().filter(({ type }) => type === "dd").map(({ props }) => props.children)).toEqual([1, 3]);
  click("Eliminar"); await action;
  expect(tree().some(({ props }) => props.role === "alert" && String(props.children).includes("antes de eliminar"))).toBe(true);
  expect(button("Eliminar")?.disabled).toBe(true);
  click("Eliminar Verano"); await action;
  click("Eliminar"); await action;
  expect(confirmDelete).toHaveBeenNthCalledWith(2, "banner", banner.id, confirmation);
  expect(refresh).toHaveBeenCalledTimes(6);
});
