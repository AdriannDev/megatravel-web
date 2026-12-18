import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DetailDialog } from "../programs/detail/dialog";
import { byName, findAll, mountHooks, queryByName, textOf } from "../programs/detail/hook-harness";
import { PrivacyControls } from "./privacy-controls";
import { getPrivacySnapshot, subscribePrivacy } from "./privacy-state";
import { trackPublicEvent } from "./ga4-analytics";

vi.mock("react", { spy: true });
vi.mock("./ga4-analytics", () => ({ Ga4Analytics: vi.fn(), trackPublicEvent: vi.fn() }));
const browser = Object.assign(new EventTarget(), { localStorage: { getItem: () => null, setItem: vi.fn() } });
const analytics = { measurementId: "G-ABCDEFGHIJ", page: { kind: "home", canonicalUrl: "https://example.org/" } } as const;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", new EventTarget());
  subscribePrivacy(() => {})();
  browser.dispatchEvent(Object.assign(new Event("storage"), { key: null }));
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test.each([["Aceptar", true], ["Rechazar", false]] as const)("resolves both permissions with %s", (label, enabled) => {
  const view = mountHooks(PrivacyControls, { analytics });
  const button = (name: string) => byName(view.tree, name, "button").props;
  expect(button("Aceptar").className).toEqual(button("Rechazar").className);
  expect(byName(view.tree, "Privacidad", "a").props.href).toMatch(/^https:.*privacyPolicyPage/);
  view.act(button(label).onClick as () => void);
  expect(getPrivacySnapshot().preferences).toEqual({ analytics: enabled, social: enabled });
  expect(queryByName(view.tree, "Configurar")).toBeUndefined();
  expect(textOf(view.tree)).toContain("Preferencias guardadas");
  view.unmount();
});

test("saves independent choices, restores them, and revokes from the footer", () => {
  const view = mountHooks(PrivacyControls, { analytics });
  const press = (name: string) => view.act(byName(view.tree, name, "button").props.onClick as () => void);
  const choices = () => findAll(view.tree, (el) => el.type === "input").map((el) => el.props);
  press("Configurar");
  expect(choices().map((c) => c.checked)).toEqual([false, false]);
  view.act(() => (choices()[1].onChange as (e: unknown) => void)({ currentTarget: { checked: true } }));
  press("Guardar preferencias");
  expect(getPrivacySnapshot().preferences).toEqual({ analytics: false, social: true });
  press("Preferencias de cookies");
  expect(choices().map((c) => c.checked)).toEqual([false, true]);
  press("Rechazar todo");
  expect(getPrivacySnapshot().preferences).toEqual({ analytics: false, social: false });
  view.unmount();
});

test("disables analytics without a provider and preserves the decision on close", () => {
  const view = mountHooks(PrivacyControls, { analytics: null });
  expect(queryByName(view.tree, "Configurar")).toBeUndefined();
  view.act(byName(view.tree, "Preferencias de cookies", "button").props.onClick as () => void);
  const [analytics, social] = findAll(view.tree, (el) => el.type === "input");
  expect(analytics.props.disabled).toBe(true);
  expect(social.props.disabled).toBeFalsy();
  view.act(findAll(view.tree, (el) => el.props.title === "Preferencias de cookies")[0].props.onClose as () => void);
  expect(getPrivacySnapshot().preferences).toBeNull();
  view.unmount();
});

test.each([
  ["Shift+Tab", "Cerrar", "Rechazar todo"],
  ["Tab", "Rechazar todo", "Cerrar"],
])("wraps %s from %s to %s inside preferences", (key, from, to) => {
  const view = mountHooks(PrivacyControls, { analytics });
  view.act(byName(view.tree, "Configurar", "button").props.onClick as () => void);
  const [dialog] = findAll(view.tree, (el) => el.type === DetailDialog);
  const modal = mountHooks(DetailDialog, dialog.props as Parameters<typeof DetailDialog>[0]);
  const controls = findAll(modal.tree, ({ type, props }) => (type === "button" || type === "input") && !props.disabled)
    .map((el) => ({ name: el.props["aria-label"] ?? textOf(el), focus() { Object.assign(document, { activeElement: this }); } }));
  const querySelectorAll = vi.fn(() => controls);
  controls.find((control) => control.name === from)?.focus();
  expect(document.activeElement).toMatchObject({ name: from });
  const event = { key: "Tab", shiftKey: key === "Shift+Tab", currentTarget: { querySelectorAll }, preventDefault: vi.fn() };
  expect(modal.tree.type).toBe("dialog");
  (modal.tree.props.onKeyDown as (event: unknown) => void)(event);
  expect(querySelectorAll).toHaveBeenCalledWith("button:enabled, input:enabled");
  expect(document.activeElement).toMatchObject({ name: to });
  expect(event.preventDefault).toHaveBeenCalledOnce();
  modal.unmount();
  view.unmount();
});

test("Escape closes preferences and restores focus to Configurar without saving", async () => {
  const view = mountHooks(PrivacyControls, { analytics });
  const trigger = { focus: () => Object.assign(document, { activeElement: trigger }) };
  Object.assign(document, { activeElement: trigger, documentElement: { style: {} }, querySelector: () => null });
  view.act(byName(view.tree, "Configurar", "button").props.onClick as () => void);
  const [dialog] = findAll(view.tree, (el) => el.type === DetailDialog);
  const close = { focus: () => Object.assign(document, { activeElement: close }) };
  const modal = mountHooks(DetailDialog, dialog.props as Parameters<typeof DetailDialog>[0], (tree) => {
    (tree.props.ref as { current: unknown }).current = { showModal() {}, close() {}, querySelector: () => null };
    (byName(tree, "Cerrar").props.ref as { current: unknown }).current = close;
  });
  expect(document.activeElement).toBe(close);
  view.install();
  view.act(() => (modal.tree.props.onCancel as (event: unknown) => void)(new Event("cancel", { cancelable: true })));
  expect(queryByName(view.tree, "Guardar preferencias")).toBeUndefined();
  modal.unmount();
  await Promise.resolve();
  expect(document.activeElement).toBe(trigger);
  expect(getPrivacySnapshot().preferences).toBeNull();
  view.unmount();
});

test("tracks only the action category without cancelling navigation", () => {
  const view = mountHooks(PrivacyControls, { analytics });
  for (const link of [{ protocol: "tel:" }, { protocol: "mailto:" }, { hostname: "wa.me" }, { hostname: "api.whatsapp.com" }, { dataset: { download: "pdf" } }]) {
    const event = new Event("click", { cancelable: true });
    Object.defineProperty(event, "target", { value: { closest: () => ({ dataset: {}, ...link }) } });
    expect(document.dispatchEvent(event)).toBe(true);
  }
  expect(vi.mocked(trackPublicEvent).mock.calls.flat()).toEqual([
    ...["phone", "email", "whatsapp", "whatsapp"].map((channel) => ({ name: "contact_click", channel })),
    { name: "download_click", type: "pdf" },
  ]);
  view.unmount();
});
