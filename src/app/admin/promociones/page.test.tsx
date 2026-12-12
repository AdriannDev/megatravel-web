import { Children, isValidElement, useRef, useState, useTransition, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listPromotions } from "../../../lib/content/promotions";
import { confirmDelete, previewDelete } from "../programas/actions";
import PromotionEditor from "./_promociones/editor";
import { upsertPromotion } from "./actions";
import PromotionsPage from "./page";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useEffect: vi.fn(), useRef: vi.fn(react.useRef),
    useState: vi.fn(react.useState), useTransition: vi.fn(react.useTransition) };
});
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/promotions", () => ({ listPromotions: vi.fn() }));
vi.mock("../programas/actions", () => ({ previewDelete: vi.fn(), confirmDelete: vi.fn() }));
vi.mock("./actions", () => ({ upsertPromotion: vi.fn() }));

const promotion = {
  id: "promo", name: "Campaña de verano", label: "Verano", style: "flash_sale", color: "#243649", startsOn: "2026-12-01",
  endsOn: "2026-12-30", version: 3, updatedAt: new Date("2026-12-06"), linkedDepartures: 0,
} as const;
const confirmation = { counts: { promotions: 1 }, token: "signed-count" };
const start = vi.fn((run: Parameters<ReturnType<typeof useTransition>[1]>[0]) => run());

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listPromotions).mockResolvedValue([promotion]);
});
afterEach(() => vi.unstubAllGlobals());

test.each([
  ["producto", false], ["marketing", true], ["administrador", true], ["ventas", false], ["reservas", false],
] as const)("R6 shows the controls for %s", async (role, canWrite) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const stream = await renderToReadableStream(<PromotionsPage />);
  await stream.allReady;
  const html = await new Response(stream).text();
  expect(verifySession).toHaveBeenCalledBefore(vi.mocked(listPromotions));
  expect(html).toContain("Verano");
  expect(html).toContain("Campaña de verano");
  expect(html).toContain("background-color:#243649");
  expect(html).toContain("Flash Sale");
  expect(html).toMatch(/2026-12-01.*2026-12-30/);
  expect(html.includes("Crear promoción")).toBe(canWrite);
  expect(html.includes('aria-label="Editar Verano"')).toBe(canWrite);
  expect(html.includes('aria-label="Eliminar Verano"')).toBe(role === "administrador");
  expect(html.includes("Solo lectura")).toBe(!canWrite);
});

type Control = {
  children?: ReactNode; "aria-label"?: string; disabled?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
};

function controls(node: ReactNode, type: string): Control[] {
  return Children.toArray(node).flatMap((child) => isValidElement<Control>(child)
    ? child.type === type ? [child.props] : controls(child.props.children, type) : []);
}

function runEditor(canDelete: boolean) {
  let operation: unknown = null;
  const focus = vi.fn();
  const close = vi.fn();
  const trigger = { current: null as HTMLButtonElement | null };
  vi.stubGlobal("document", { getElementById: () => ({ focus }) });
  const render = () => {
    vi.mocked(useRef).mockReturnValueOnce({ current: { close } }).mockReturnValueOnce(trigger);
    vi.mocked(useState).mockReturnValueOnce([operation, (next: unknown) => {
      operation = typeof next === "function" ? next(operation) : next;
    }]).mockReturnValueOnce(["", vi.fn()]);
    vi.mocked(useTransition).mockReturnValueOnce([false, start]);
    return PromotionEditor({ items: [promotion], canWrite: true, canDelete });
  };
  return {
    render, focus, close,
    click(label: string) {
      const button = controls(render(), "button").find((entry) => (entry["aria-label"] ?? entry.children) === label);
      button!.onClick!({ currentTarget: { focus } } as unknown as MouseEvent<HTMLButtonElement>);
    },
    async submit() {
      controls(render(), "form")[0].onSubmit?.({ preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>);
      await start.mock.results.at(-1)?.value;
    },
  };
}

test.each(["marketing", "administrador"] as const)("R6 sends style on create and the loaded version on edit as %s", async (role) => {
  const editor = runEditor(role === "administrador");
  const { name, label, color, startsOn, endsOn } = promotion;
  const data = { name, label, color, startsOn, endsOn, style: "cinta" };
  const form = new FormData();
  for (const [key, value] of Object.entries(data)) form.set(key, value);
  vi.stubGlobal("FormData", vi.fn(function () { return form; }));
  vi.mocked(upsertPromotion).mockResolvedValueOnce({ id: "new", version: 1 }).mockResolvedValueOnce({ id: promotion.id, version: 4 });
  form.set("startsOn", "");
  form.set("endsOn", "");
  editor.click("Crear promoción");
  expect(renderToStaticMarkup(editor.render())).toContain('<option value="estandar" selected="">Estándar</option>');
  await editor.submit();
  form.set("startsOn", startsOn);
  form.set("endsOn", endsOn);
  editor.click("Editar Verano");
  expect(renderToStaticMarkup(editor.render())).toContain('<option value="flash_sale" selected="">Flash Sale</option>');
  await editor.submit();
  expect(vi.mocked(upsertPromotion).mock.calls).toEqual([[null, { ...data, startsOn: null, endsOn: null }, undefined], [promotion.id, data, 3]]);
  vi.mocked(upsertPromotion).mockResolvedValueOnce({ error: "conflict" });
  editor.click("Editar Verano");
  await editor.submit();
  expect(renderToStaticMarkup(editor.render())).toMatch(/role="alert"[^>]*>Los datos cambiaron\. Revisa la versión actual antes de guardar\./);
  expect(renderToStaticMarkup(editor.render())).toMatch(/disabled=""[^>]*>Guardar<\/button>/);
});

test("R6 previews the signed count and deletes only after confirmation", async () => {
  const editor = runEditor(true);
  vi.mocked(previewDelete).mockResolvedValue(confirmation);
  vi.mocked(confirmDelete).mockResolvedValue({ deleted: confirmation.counts });
  editor.click("Eliminar Verano");
  expect(renderToStaticMarkup(editor.render())).toMatch(/disabled=""[^>]*>Eliminar<\/button>/);
  await vi.waitFor(() => expect(renderToStaticMarkup(editor.render())).toMatch(/Promociones · 1/));
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("promotion", promotion.id);
  expect(confirmDelete).not.toHaveBeenCalled();
  await editor.submit();
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("promotion", promotion.id, confirmation);
  expect(editor.close).toHaveBeenCalledBefore(editor.focus);
  expect(refresh).toHaveBeenCalledOnce();
});

test.each(["preview", "confirmation"])("R6 blocks deletion on an in-use conflict during %s", async (step) => {
  const editor = runEditor(true);
  vi.mocked(previewDelete).mockResolvedValue({ error: "conflict" });
  vi.mocked(confirmDelete).mockResolvedValue({ error: "conflict" });
  if (step === "confirmation") vi.mocked(previewDelete).mockResolvedValueOnce(confirmation);
  editor.click("Eliminar Verano");
  if (step === "confirmation") {
    await vi.waitFor(() => expect(renderToStaticMarkup(editor.render())).toMatch(/Promociones · 1/));
    await editor.submit();
  }
  const alert = /role="alert"[^>]*>Esta promoción está en uso en una o más salidas\. Quita su asignación antes de eliminarla\./;
  await vi.waitFor(() => expect(renderToStaticMarkup(editor.render())).toMatch(alert));
  expect(renderToStaticMarkup(editor.render())).toMatch(/disabled=""[^>]*>Eliminar<\/button>/);
  await editor.submit();
  expect(confirmDelete).toHaveBeenCalledTimes(step === "confirmation" ? 1 : 0);
  expect(editor.close).not.toHaveBeenCalled();
});

test("R6 requests a fresh confirmation after the promotion changes", async () => {
  const editor = runEditor(true);
  const renewed = { ...confirmation, token: "new-signed-count" };
  vi.mocked(previewDelete).mockResolvedValueOnce(confirmation).mockResolvedValueOnce(renewed);
  vi.mocked(confirmDelete).mockResolvedValueOnce({ error: "conflict" }).mockResolvedValueOnce({ deleted: confirmation.counts });
  editor.click("Eliminar Verano");
  await vi.waitFor(() => expect(renderToStaticMarkup(editor.render())).toMatch(/Promociones · 1/));
  await editor.submit();
  expect(renderToStaticMarkup(editor.render())).toMatch(/role="alert"[^>]*>Los datos cambiaron\. Revisa la versión actual antes de eliminar\./);
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("promotion", promotion.id, confirmation);
  await editor.submit();
  expect(confirmDelete).toHaveBeenLastCalledWith("promotion", promotion.id, renewed);
});
