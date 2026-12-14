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
import { changeAdminUserRoleAction, createAdminUserAction, resetAdminUserPasswordAction, setAdminUserActiveAction, unlockAdminUserAction } from "./_actions/usuarios/actions";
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
  setAdminUserActiveAction: vi.fn(), unlockAdminUserAction: vi.fn(),
}));
vi.mock("../_ui/toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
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

test("settings keep the draft and offer reload on conflict, and use the returned version on resave", async () => {
  const settle = queuedTransitions();
  const ui = mountHooks(SettingsEditor, { values: settings });
  vi.stubGlobal("FormData", class {
    get(name: keyof typeof settings) { return settings[name]; }
    getAll(name: keyof typeof settings) { return settings[name]; }
  });
  vi.mocked(updateContentSettingsAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" });
  for (const version of [7, 8]) {
    ui.act(() => submit(ui.tree));
    await settle();
    ui.render();
    expect(updateContentSettingsAction).toHaveBeenLastCalledWith({ ...settings, version });
  }
  expect(textOf(ui.tree)).toContain("Recargar");
});

const panel = (user = account) => mountHooks(UsersPanel, { users: [user], currentId: session.userId, now: 0 });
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
