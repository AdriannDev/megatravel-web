import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, textOf, type Element } from "../../../components/programs/detail/hook-harness";
import { listAdminAudit, listAdminAuditOptions } from "../../../lib/admin/audit";
import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { listAdminUsers, type AdminUser } from "../../../lib/auth/users";
import { getContentSettings } from "../../../lib/content/settings";
import { queuedTransitions } from "../_picker/queued-transitions";
import { AdminDialog } from "../_ui/dialog";
import { updateContentSettingsAction } from "../catalogos/actions";
import { changeAdminUserRoleAction, createAdminUserAction, deleteAdminUserAction, resetAdminUserPasswordAction, setAdminUserActiveAction, unlockAdminUserAction } from "./_actions/usuarios/actions";
import { SettingsEditor } from "./_administracion/settings";
import { UsersPanel } from "./_administracion/users";
import Page from "./page";

vi.mock("react", { spy: true });
vi.mock("../../../lib/auth/dal", () => ({ requireRole: vi.fn(), ForbiddenError: class extends Error {} }));
vi.mock("../../../lib/admin/audit", () => ({ listAdminAudit: vi.fn(), listAdminAuditOptions: vi.fn() }));
vi.mock("../../../lib/auth/users", () => ({ listAdminUsers: vi.fn() }));
vi.mock("../../../lib/content/settings", () => ({ getContentSettings: vi.fn() }));
vi.mock("../catalogos/actions", () => ({ updateContentSettingsAction: vi.fn() }));
vi.mock("./_actions/usuarios/actions", () => ({
  changeAdminUserRoleAction: vi.fn(), createAdminUserAction: vi.fn(), resetAdminUserPasswordAction: vi.fn(),
  setAdminUserActiveAction: vi.fn(), unlockAdminUserAction: vi.fn(), deleteAdminUserAction: vi.fn(),
}));
const toast = vi.hoisted(() => vi.fn());
vi.mock("../_ui/toast", () => ({ useToast: () => ({ toast }) }));
vi.mock("next/navigation", async (original) => ({
  ...await original<typeof import("next/navigation")>(), useRouter: () => ({ refresh: vi.fn() }),
}));

const session = { role: "administrador", userId: "admin" } as const;
const account: AdminUser = { id: "other", email: "ana@example.test", displayName: null, role: "producto",
  active: true, lockedUntil: null, mustChangePassword: false, lastLoginAt: null };
const settings = { version: 7, whatsapp: "51999999999", contactLabel: null, generalTermsUrl: null, legalNotice: "Aviso",
  defaultConditions: ["Primera"], defaultHotelNotes: [], defaultRateNotes: [], defaultSupplementNotes: [] };
const page = async (params: Record<string, string> = {}) => renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));

beforeEach(() => {
  vi.mocked(requireRole).mockResolvedValue(session);
  vi.mocked(listAdminUsers).mockResolvedValue([account]);
  vi.mocked(getContentSettings).mockResolvedValue({
    ...settings, id: 1, timezone: "America/Lima", createdAt: new Date(), updatedAt: new Date(), createdBy: null, updatedBy: null,
  });
  vi.mocked(listAdminAudit).mockResolvedValue({ total: 0, nextCursor: null, items: [] });
  vi.mocked(listAdminAuditOptions).mockResolvedValue({ actors: [], actions: [] });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

test.each(["marketing", "ventas", "reservas", "producto"] as const)("%s cannot load data from forbidden URLs", async (role) => {
  vi.mocked(requireRole).mockImplementation(async (...roles) => {
    if (!roles.includes(role)) throw new ForbiddenError();
    return { ...session, role };
  });
  await expect(page()).rejects.toThrow(role === "producto" ? "NEXT_REDIRECT" : "404");
  for (const pestana of ["configuracion", "usuarios", "otra", ...role === "producto" ? [] : ["historial"]]) {
    await expect(page({ pestana })).rejects.toThrow("404");
  }
  for (const read of [listAdminUsers, getContentSettings, listAdminAudit, listAdminAuditOptions]) expect(read).not.toHaveBeenCalled();
});

test("Producto only gets its authorized history", async () => {
  const actor = { ...session, role: "producto" } as const;
  vi.mocked(requireRole).mockResolvedValue(actor);
  const html = await page({ pestana: "historial" });
  expect(html).toContain("Historial de cambios (0)");
  expect(html).not.toMatch(/Usuarios|Configuración y Plantillas/);
  expect(listAdminAudit).toHaveBeenCalledWith(actor, expect.anything());
  expect(listAdminAuditOptions).toHaveBeenCalledWith(actor);
  expect(getContentSettings).not.toHaveBeenCalled();
  expect(listAdminUsers).not.toHaveBeenCalled();
});

test("Administrador has three linked tabs and the settings default", async () => {
  const html = await page();
  for (const label of ["Configuración y Plantillas", "Usuarios (1)", "Historial de cambios (0)", "WhatsApp comercial", "Guardar configuración"]) {
    expect(html).toContain(label);
  }
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toMatch(/Aviso legal global \(predeterminado para las condiciones del programa\)<textarea[^>]*name="legalNotice"[^>]*>Aviso<\/textarea>/);
  expect(html).not.toMatch(/vigencia|Correos observados/i);
  const users = await page({ pestana: "usuarios" });
  expect(users).toContain("Sin nombre");
  expect(users).toContain("Crear usuario");
});

test("history focuses filtered results without taking focus on the initial tab", async () => {
  const initial = await page({ pestana: "historial" });
  expect(initial).toContain('action="/admin/administracion#resultados"');
  expect(initial).not.toMatch(/<section id="resultados"[^>]*autofocus/i);
  const filtered = await page({ pestana: "historial", registro: "MTPE" });
  expect(filtered).toMatch(/<section id="resultados"[^>]*tabindex="-1"[^>]*autofocus/i);
});

test("history distinguishes empty states and carries filters only on next-page links", async () => {
  const params = { pestana: "historial", desde: "2026-03-01", hasta: "2026-03-02", accion: "alta", responsable: "actor", registro: "MTPE", cursor: "prev" };
  expect(await page({ pestana: "historial" })).toContain("Aún no hay cambios registrados");
  expect(await page(params)).toContain("No hay cambios para estos filtros");
  expect(listAdminAudit).toHaveBeenLastCalledWith(session, {
    from: params.desde, to: params.hasta, actor: "actor", action: "alta", record: "MTPE", cursor: "prev",
  });
  vi.mocked(listAdminAudit).mockResolvedValue({ total: 60, nextCursor: "abc+", items: [{
    key: "k", timestamp: "2026-03-02T02:00:00Z", actor: "Ana", action: "alta", record: "MTPE", summary: "Creación",
  }] });
  const html = await page(params);
  expect(html).toContain("Historial de cambios (60)");
  expect(html).toContain("Siguiente");
  expect(html).toContain("registro=MTPE");
  expect(html).toContain("cursor=abc%2B");
  expect(html).not.toContain("cursor=prev");
  expect(html).toMatch(/0?1\/0?3\/2026/);
});

const click = (tree: Element, label: string) => (byName(tree, label, "button").props.onClick as () => void)();
const submit = (tree: Element) => (findAll(tree, e => e.type === "form")[0].props.onSubmit as (event: object) => void)({ preventDefault() {}, currentTarget: {} });
const whatsappField = (tree: Element) => findAll(tree, e => e.props.name === "whatsapp")[0];
const typeWhatsApp = (tree: Element, value: string) =>
  (whatsappField(tree).props.onChange as (event: object) => void)({ target: { value } });

test("settings preview the CRM number while keeping the pasted link editable", () => {
  queuedTransitions();
  const ui = mountHooks(SettingsEditor, { values: settings });
  const link = "https://api.whatsapp.com/send?phone=10000000000&text=EJEMPLO";
  ui.act(() => typeWhatsApp(ui.tree, link));
  expect(textOf(ui.tree)).toContain("Se guardará 10000000000");
  expect(whatsappField(ui.tree).props.value).toBe(link);
  ui.act(() => typeWhatsApp(ui.tree, "123456789"));
  expect(textOf(ui.tree)).toContain("Incluye el código de país");
  expect(whatsappField(ui.tree).props["aria-invalid"]).toBe(true);
  expect(whatsappField(ui.tree).props["aria-describedby"]).toContain("phone-status");
  ui.act(() => typeWhatsApp(ui.tree, "http://wa.me/10000000000"));
  expect(textOf(ui.tree)).toContain("Pega un enlace HTTPS de api.whatsapp.com, wa.me o web.whatsapp.com");
});

test("settings keep the draft and offer reload on conflict, and use the returned version on resave", async () => {
  const settle = queuedTransitions();
  const ui = mountHooks(SettingsEditor, { values: settings });
  vi.stubGlobal("FormData", class {
    get(name: keyof typeof settings) { return settings[name]; }
    getAll(name: keyof typeof settings) { return settings[name]; }
  });
  vi.mocked(updateContentSettingsAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" });
  ui.act(() => typeWhatsApp(ui.tree, "10000000000"));
  for (const version of [7, 8]) {
    ui.act(() => submit(ui.tree));
    await settle();
    ui.render();
    const request = vi.mocked(updateContentSettingsAction).mock.lastCall?.[0];
    expect(request).toMatchObject({ version, legalNotice: settings.legalNotice, defaultConditions: settings.defaultConditions });
    if (version === 7) expect(request).toHaveProperty("whatsapp", "10000000000");
    else expect(request).not.toHaveProperty("whatsapp");
  }
  ui.act(() => typeWhatsApp(ui.tree, "10000000001"));
  ui.act(() => click(ui.tree, "Recargar versión actual"));
  await settle();
  ui.render({ values: { ...settings, version: 9 } });
  expect(textOf(ui.tree)).toContain("Revisa el WhatsApp pendiente");
  expect(whatsappField(ui.tree).props.value).toBe("10000000001");
});

test("legacy WhatsApp is visible with a correction message and can be left alone or cleared", async () => {
  const settle = queuedTransitions();
  const ui = mountHooks(SettingsEditor, { values: { ...settings, whatsapp: "123456789" } });
  const terms = vi.fn().mockReturnValueOnce("http://example.test").mockReturnValue(null);
  vi.stubGlobal("FormData", class {
    get(name: string) { return name === "generalTermsUrl" ? terms() : null; }
    getAll() { return []; }
  });
  vi.mocked(updateContentSettingsAction).mockResolvedValueOnce({ error: "validation" }).mockResolvedValueOnce({ version: 8 });
  expect(textOf(ui.tree)).toContain("Incluye el código de país");
  expect(whatsappField(ui.tree).props.value).toBe("123456789");
  ui.act(() => submit(ui.tree));
  await settle();
  expect(updateContentSettingsAction).toHaveBeenLastCalledWith(expect.objectContaining({ generalTermsUrl: "http://example.test" }));
  expect(vi.mocked(updateContentSettingsAction).mock.lastCall?.[0]).not.toHaveProperty("whatsapp");
  expect(textOf(ui.render())).toContain("Revisa los demás campos de configuración");
  ui.act(() => typeWhatsApp(ui.tree, ""));
  ui.act(() => submit(ui.tree));
  await settle();
  expect(updateContentSettingsAction).toHaveBeenLastCalledWith(expect.objectContaining({ whatsapp: "", version: 7 }));
});

const panel = (user = account) => mountHooks(UsersPanel, { users: [user], currentId: session.userId, now: 0 });
const removeUser = "Eliminar · " + account.email;

test("only other accounts offer deletion, last even on a locked row", () => {
  queuedTransitions();
  const own = panel({ ...account, id: session.userId });
  expect(findAll(own.tree, e => e.props["aria-label"] === removeUser)).toHaveLength(0);
  const locked = panel({ ...account, lockedUntil: new Date(1000) });
  const actions = findAll(locked.tree, e => e.type === "button" && !!e.props.title);
  expect(actions).toHaveLength(5);
  expect(actions.at(-1)?.props["aria-label"]).toBe(removeUser);
});

test("deletion warns before submitting, defaults to cancel and focuses create after success", async () => {
  const settle = queuedTransitions();
  const ui = panel();
  const focus = vi.fn();
  const create = byName(ui.tree, "Crear usuario", "button");
  (create.props.ref as { current: unknown }).current = { focus };
  ui.act(() => click(ui.tree, removeUser));
  const [dialog] = findAll(ui.tree, e => e.type === AdminDialog);
  expect(dialog.props.alert).toBe(true);
  expect(byName(dialog, "Cancelar", "button").props["data-initial-focus"]).toBe(true);
  expect(textOf(dialog)).toContain("Se eliminará la cuenta y se cerrarán sus sesiones. No se puede deshacer. Lo que creó se conserva y su nombre seguirá en el historial.");
  ui.act(() => click(ui.tree, "Cancelar"));
  expect(deleteAdminUserAction).not.toHaveBeenCalled();
  expect(focus).not.toHaveBeenCalled();
  ui.act(() => click(ui.tree, removeUser));
  vi.stubGlobal("FormData", class {});
  vi.mocked(deleteAdminUserAction).mockResolvedValue({ ok: true });
  ui.act(() => submit(ui.tree));
  await settle();
  ui.render({ users: [] });
  expect(deleteAdminUserAction).toHaveBeenCalledExactlyOnceWith(account.id);
  expect(findAll(ui.tree, e => e.type === AdminDialog)).toHaveLength(0);
  expect(toast).toHaveBeenCalledWith("Usuario eliminado");
  expect(focus).toHaveBeenCalledOnce();
});

test.each([
  ["validation", "Revisa los datos del usuario."],
  ["forbidden", "No tienes permiso para realizar esta acción."],
  ["conflict", "La cuenta ha cambiado. Recarga la página para ver los datos actuales."],
  ["self", "No puedes eliminar tu propia cuenta."],
  ["last_admin", "Debe quedar al menos un administrador activo con contraseña permanente"],
  ["in_use", "Esta cuenta tiene anulaciones o cierres registrados en Operaciones, o una subida de video en curso. Desactívala para quitarle el acceso."],
] as const)("keeps the account dialog open and explains deletion failure %s", async (error, message) => {
  const settle = queuedTransitions();
  const ui = panel({ ...account, active: false });
  vi.stubGlobal("FormData", class {});
  vi.mocked(deleteAdminUserAction).mockResolvedValue({ error });
  ui.act(() => click(ui.tree, removeUser));
  ui.act(() => submit(ui.tree));
  await settle();
  const [dialog] = findAll(ui.render(), e => e.type === AdminDialog);
  expect(textOf(findAll(dialog, e => e.props.role === "alert")[0])).toBe(message);
  expect(toast).not.toHaveBeenCalled();
});

test.each([
  ["Cambiar rol", changeAdminUserRoleAction], ["Desactivar", setAdminUserActiveAction], ["Restablecer contraseña", resetAdminUserPasswordAction],
] as const)("%s identifies the user and warns about closing sessions before submitting", async (label, action) => {
  const settle = queuedTransitions();
  const ui = panel();
  ui.act(() => click(ui.tree, label + " · " + account.email));
  expect(textOf(ui.tree)).toContain("sesiones");
  expect(textOf(findAll(ui.tree, e => e.type === AdminDialog)[0])).toContain(account.email);
  expect(action).not.toHaveBeenCalled();
  vi.stubGlobal("FormData", class { get() { return "ventas"; } });
  vi.mocked(action).mockResolvedValue({ error: "last_admin" });
  ui.act(() => submit(ui.tree));
  await settle();
  expect(textOf(ui.render())).toContain("Debe quedar al menos un administrador activo con contraseña permanente");
});

test.each(["Crear usuario", "Restablecer contraseña · " + account.email])("%s discards the temporary password on close", async label => {
  const settle = queuedTransitions();
  const ui = panel();
  const writeText = vi.fn();
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  vi.stubGlobal("FormData", class { get() { return "dato"; } });
  const result = { id: account.id, temporaryPassword: "only-once" };
  vi.mocked(createAdminUserAction).mockResolvedValue(result);
  vi.mocked(resetAdminUserPasswordAction).mockResolvedValue(result);
  ui.act(() => click(ui.tree, label));
  ui.act(() => submit(ui.tree));
  await settle();
  expect(textOf(ui.render())).toContain(result.temporaryPassword);
  ui.act(() => click(ui.tree, "Copiar contraseña"));
  expect(writeText).toHaveBeenCalledWith(result.temporaryPassword);
  ui.act(() => (findAll(ui.tree, e => e.type === AdminDialog)[0].props.onClose as () => void)());
  expect(textOf(ui.tree)).not.toContain(result.temporaryPassword);
});

test("access restrictions take priority over a pending password change and can be undone", async () => {
  const settle = queuedTransitions();
  vi.stubGlobal("FormData", class {});
  for (const active of [false, true]) {
    const ui = panel({ ...account, active, lockedUntil: new Date(1000), mustChangePassword: true });
    expect(textOf(ui.tree)).toContain(active ? "Bloqueado" : "Desactivado");
    expect(textOf(ui.tree)).not.toContain("Cambio de contraseña pendiente");
    const action = active ? unlockAdminUserAction : setAdminUserActiveAction;
    vi.mocked(action).mockResolvedValue({ ok: true });
    ui.act(() => click(ui.tree, (active ? "Desbloquear" : "Reactivar") + " · " + account.email));
    ui.act(() => submit(ui.tree));
    await settle();
    expect(action).toHaveBeenCalledOnce();
  }
});
