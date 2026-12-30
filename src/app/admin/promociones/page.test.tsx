import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listPromotions } from "../../../lib/content/promotions";
import { byName, findAll, mountHooks } from "../../../components/programs/detail/hook-harness";
import { confirmDelete, previewDelete } from "../programas/actions";
import { queuedTransitions } from "../_picker/queued-transitions";
import { ConfirmDelete } from "../_ui/confirm-delete";
import { useToast } from "../_ui/toast";
import PromotionEditor, { labelInk, promotionDates } from "./_promociones/editor";
import { upsertPromotion } from "./actions";
import PromotionsPage from "./page";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("react", { spy: true });
const toast = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("../../../lib/content/promotions", () => ({ listPromotions: vi.fn() }));
vi.mock("../programas/actions", () => ({ previewDelete: vi.fn(), confirmDelete: vi.fn() }));
vi.mock("../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("./actions", () => ({ upsertPromotion: vi.fn() }));

const promotion = {
  id: "promo", name: "Campaña de verano", label: "Verano", style: "flash_sale", color: "#243649", startsOn: "2026-12-01",
  endsOn: "2026-12-30", design: "generica", version: 3, updatedAt: new Date("2026-12-06"), linkedDepartures: 4,
} as const;
let settle: () => Promise<void>;

beforeEach(() => {
  vi.mocked(listPromotions).mockResolvedValue([promotion]);
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

test.each([
  ["producto", false], ["marketing", true], ["administrador", true], ["ventas", false], ["reservas", false],
] as const)("R2 %s sees the prototype list with its controls", async (role, canWrite) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  const html = await new Response(await renderToReadableStream(await PromotionsPage())).text();
  expect(html).toMatch(/^<main class="grid gap-5 p-4 pb-12 sm:p-6">/);
  for (const text of ["Campañas Comerciales", "Campaña de verano", "Verano", "background-color:#243649", "Flash Sale",
    "1 dic. 2026 al 30 dic. 2026", "4 salidas vinculadas"]) expect(html).toContain(text);
  expect(html.includes("Nueva promoción")).toBe(canWrite);
  expect(html.includes('aria-label="Editar Campaña de verano"')).toBe(canWrite);
  expect(html.includes('aria-label="Eliminar Campaña de verano"')).toBe(role === "administrador");
  expect(html.includes("Solo lectura")).toBe(!canWrite);
  expect(html).not.toContain("<form id=\"promotion-form\"");
});

test("B5 dates and label ink follow the prototype and AA", () => {
  expect(promotionDates({ startsOn: null, endsOn: null })).toBe("Sin vigencia definida");
  expect(promotionDates({ startsOn: "2027-01-01", endsOn: null })).toBe("Desde 1 ene. 2027");
  expect(promotionDates({ startsOn: null, endsOn: "2027-01-02" })).toBe("Hasta 2 ene. 2027");
  expect(labelInk("#243649")).toBe("#ffffff");
  expect(labelInk("#fbbf24")).toBe("#0f172a");
});

function editor(canDelete = false) {
  settle = queuedTransitions();
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  return mountHooks(PromotionEditor, { items: [promotion], canWrite: true, canDelete }, undefined, ["PromotionForm"]);
}
const data = { name: "Cyber", label: "CYBER", color: "#123456", style: "triple_incentivo", design: "semana_santa", startsOn: "", endsOn: "2027-02-01" };
function submit(harness: ReturnType<typeof editor>) {
  vi.stubGlobal("FormData", class { get(name: keyof typeof data) { return data[name]; } });
  const form = findAll(harness.tree, (element) => element.type === "form")[0];
  harness.act(() => (form.props.onSubmit as (event: object) => void)({ preventDefault: vi.fn(), currentTarget: {} }));
}

test("R9 offers independent label and card choices and previews the public label", () => {
  const harness = editor();
  harness.act(() => (byName(harness.tree, /Nueva promoción/, "button").props.onClick as () => void)());
  const selects = findAll(harness.tree, (element) => element.type === "select");
  expect(selects.map(({ props }) => [props.name, props.defaultValue])).toEqual([["design", "generica"], ["style", "estandar"]]);
  expect(findAll(harness.tree, (element) => element.type === "option").map(({ props }) => props.children)).toEqual([
    "Genérica", "Fiestas Patrias", "Semana Santa", "Crucero Mega", "Año Nuevo", "San Valentín", "Normal", "Flash Sale", "Triple Incentivo",
  ]);
  const input = findAll(harness.tree, (element) => element.props.name === "label")[0];
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { value: "Cyber" } }));
  expect(byName(harness.tree, "Cyber", "output")).toBeDefined();
  harness.act(() => (selects[0].props.onChange as (event: object) => void)({ currentTarget: { value: "san_valentin" } }));
  const preview = renderToStaticMarkup(byName(harness.tree, "Cyber", "output"));
  expect(preview.match(/lucide-heart/g)).toHaveLength(2);
});

test("R9 sends the design and style on create and the loaded version on edit", async () => {
  vi.mocked(upsertPromotion).mockResolvedValue({ id: "promo", version: 4 });
  const harness = editor();
  harness.act(() => (byName(harness.tree, /Nueva promoción/, "button").props.onClick as () => void)());
  submit(harness);
  await settle();
  harness.render();
  expect(upsertPromotion).toHaveBeenLastCalledWith(null, { ...data, startsOn: null }, undefined);
  expect(toast).toHaveBeenCalledWith("Promoción creada");
  expect(findAll(harness.tree, (element) => element.type === "form")).toHaveLength(0);
  harness.act(() => (byName(harness.tree, "Editar Campaña de verano").props.onClick as () => void)());
  expect(findAll(harness.tree, (element) => element.props.name === "style")[0].props.defaultValue).toBe("flash_sale");
  expect(findAll(harness.tree, (element) => element.props.name === "design")[0].props.defaultValue).toBe(promotion.design);
  submit(harness);
  await settle();
  expect(upsertPromotion).toHaveBeenLastCalledWith("promo", { ...data, startsOn: null }, 3);
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("C15 a stale version is a toast and a refresh; validation stays in the dialog", async () => {
  vi.mocked(upsertPromotion).mockResolvedValueOnce({ error: "validation" }).mockResolvedValueOnce({ error: "conflict" });
  const harness = editor();
  harness.act(() => (byName(harness.tree, "Editar Campaña de verano").props.onClick as () => void)());
  submit(harness);
  await settle();
  harness.render();
  expect(findAll(harness.tree, (element) => element.props.role === "alert")[0].props.children).toBe("Revisa los campos indicados antes de guardar.");
  submit(harness);
  await settle();
  harness.render();
  expect(toast).toHaveBeenCalledWith("Los datos cambiaron. Se cargó la versión actual.", "warning");
  expect(findAll(harness.tree, (element) => element.type === "form")).toHaveLength(0);
  expect(refresh).toHaveBeenCalledOnce();
});

test("C8 the Administrador deletes through the two-step ConfirmDelete", async () => {
  const harness = editor(true);
  harness.act(() => (byName(harness.tree, "Eliminar Campaña de verano").props.onClick as () => void)());
  const dialog = findAll(harness.tree, (element) => element.type === ConfirmDelete)[0].props;
  expect(dialog.description).toContain("4 salidas vinculadas");
  await (dialog.preview as () => Promise<unknown>)();
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("promotion", "promo");
  const confirmation = { counts: { promotions: 1 }, token: "t" };
  await (dialog.confirm as (c: object) => Promise<unknown>)(confirmation);
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("promotion", "promo", confirmation);
});
