import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server";
import ts from "typescript";
import { beforeEach, expect, test, vi } from "vitest";
import { requireRole } from "../../lib/auth/dal";
import { SESSION_COOKIE, validateSessionToken } from "../../lib/auth/session";
import { searchPrograms } from "../../lib/content/editor";
import { PERMISSIONS } from "../../lib/content/permissions";
import { proxy } from "../../proxy";
import { changeRequiredPasswordAction } from "./cambiar-contrasena/actions";
import { searchProgramsAction, updateQuota } from "./programas/actions";
import { markAlertsReadAction } from "./operaciones/actions";
import { saveConsolidatedColumnsAction } from "./operaciones/consolidado/actions";
import { listLibraryAction, mediaUsageAction } from "./medios/actions";
import {
  addMovementAction, addNoteAction, cancelBookingAction, cancelPassengerAction, closeDeadlineAction,
  completeSeparationAction, createBookingListItemAction, saveBookingAction, searchBookingListAction,
  updateSeparationAction,
} from "./operaciones/salidas/[id]/[[...vista]]/actions";
import { updateQuotasAction } from "./salidas/actions";
import { POST as uploadPickerImage } from "./selector-medios/[contexto]/route";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "session-token" }) }) }));
vi.mock(import("../../lib/auth/dal"), async (importOriginal) => {
  const dal = await importOriginal();
  return { ...dal, requireRole: vi.fn(dal.requireRole) };
});
vi.mock(import("../../lib/content/editor"), async (importOriginal) => ({
  ...(await importOriginal()), searchPrograms: vi.fn(),
}));

vi.mock(import("../../lib/auth/session"), async (importOriginal) => ({
  ...(await importOriginal()),
  validateSessionToken: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(validateSessionToken).mockReset();
});

function isServerActionFile(source: ts.SourceFile) {
  for (const statement of source.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
    if (statement.expression.text === "use server") return true;
  }
  return false;
}

function hasSessionCheck(node: ts.Node): boolean {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    ["verifySession", "requireRole", "assertCan", "handlePickerImageUpload"].includes(node.expression.text)
  ) {
    return true;
  }
  return ts.forEachChild(node, hasSessionCheck) ?? false;
}

test("CMS pages, route handlers and server action files check the session or a permission", () => {
  const root = fileURLToPath(new URL(".", import.meta.url));
  const unguarded: string[] = [];

  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.[jt]sx?$/.test(entry.name)) continue;

    const path = join(entry.parentPath, entry.name);
    const relativePath = relative(root, path);
    if (relativePath.split(sep)[0] === "login") continue;

    const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
    if ((/^(page|route)\.[jt]sx?$/.test(entry.name) || isServerActionFile(source)) && !hasSessionCheck(source)) {
      unguarded.push(relativePath);
    }
  }

  expect(unguarded.sort()).toEqual([]);
});

test("the media picker route rejects an invalid session without the proxy", async () => {
  vi.mocked(validateSessionToken).mockResolvedValueOnce(null);
  const request = new Request("https://example.com/admin/selector-medios/banners", { method: "POST" });

  const response = await uploadPickerImage(request, { params: Promise.resolve({ contexto: "banners" }) });

  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: { code: "UNAUTHENTICATED", details: [] } });
  expect(validateSessionToken).toHaveBeenCalledExactlyOnceWith("session-token");
});

const actionFiles = import.meta.glob<Record<string, () => Promise<unknown>>>(["./**/actions.ts", "!./login/**"], { eager: true });
const writeActions = Object.entries(actionFiles).flatMap(([file, actions]) =>
  Object.entries(actions).filter(([, action]) => action !== searchProgramsAction && action !== markAlertsReadAction
    && action !== listLibraryAction && action !== mediaUsageAction && action !== changeRequiredPasswordAction)
    .map(([name, action]) => ({ name: `${file} ${name}`, action })),
);

// Booking and booking-list actions accept Reservas with bookings.write and reject empty input.
const BOOKING_WRITE_ACTIONS: readonly unknown[] = [
  saveBookingAction, updateSeparationAction, completeSeparationAction,
  cancelBookingAction, cancelPassengerAction, addNoteAction, closeDeadlineAction,
  searchBookingListAction, createBookingListItemAction,
];
// Spec 019: quota movements of the departure detail (operations.movements, which Reservas also holds).
const MOVEMENT_ACTIONS: readonly unknown[] = [addMovementAction];

test.each(writeActions)("$name checks the role before accepting writes", async ({ action }) => {
  for (const role of ["ventas", "reservas"] as const) {
    vi.mocked(requireRole).mockClear();
    vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });
    const canMoveQuota = role === "reservas" && (action === updateQuota || action === updateQuotasAction);
    const canWriteBookings = role === "reservas" && BOOKING_WRITE_ACTIONS.includes(action);
    const canMoveOperationsQuota = role === "reservas" && MOVEMENT_ACTIONS.includes(action);
    const canSaveColumns = action === saveConsolidatedColumnsAction;
    await expect(action()).resolves.toEqual({ error: canMoveQuota || canWriteBookings || canMoveOperationsQuota || canSaveColumns ? "validation" : "forbidden" });
    expect(requireRole).toHaveBeenCalled();
    if (BOOKING_WRITE_ACTIONS.includes(action)) expect(requireRole).toHaveBeenCalledWith(...PERMISSIONS["bookings.write"]);
    if (MOVEMENT_ACTIONS.includes(action)) expect(requireRole).toHaveBeenCalledWith(...PERMISSIONS["operations.movements"]);
    if (canSaveColumns) expect(requireRole).toHaveBeenCalledWith(...PERMISSIONS["operations.view"]);
  }
});

test("direct CMS reads and writes redirect a temporary session before doing work", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role: "administrador", mustChangePassword: true });
  const change = { digest: expect.stringContaining(";/admin/cambiar-contrasena;") };
  await expect(searchProgramsAction("MTPE-10038")).rejects.toMatchObject(change);
  for (const { action } of writeActions) {
    await expect(action()).rejects.toMatchObject(change);
  }
  expect(searchPrograms).not.toHaveBeenCalled();
});

test("a normal session cannot call the required password change action", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role: "administrador" });
  await expect(changeRequiredPasswordAction(undefined, new FormData())).rejects.toMatchObject({
    digest: expect.stringContaining(";/admin;"),
  });
});

// Spec 019 R8: every role marks its own notices read, so the role check passes and the missing keys are a validation error.
test.each(["administrador", "producto", "marketing", "ventas", "reservas"] as const)("%s reaches markAlertsReadAction through requireRole", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });
  await expect((markAlertsReadAction as () => Promise<unknown>)()).resolves.toEqual({ error: "validation" });
  expect(requireRole).toHaveBeenCalledWith(...PERMISSIONS["operations.alerts.read"]);
});

test.each(["administrador", "producto", "marketing", "ventas", "reservas"] as const)("%s can read global search results", async (role) => {
  const rows = [{ id: "program", mtpeCode: 10038, title: "Circuito Perú", cities: [], zone: null, retirementLeadDays: 0 }];
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });
  vi.mocked(searchPrograms).mockResolvedValue(rows);
  await expect(searchProgramsAction("MTPE-10038")).resolves.toEqual(rows);
  expect(validateSessionToken).toHaveBeenCalledExactlyOnceWith("session-token");
  expect(searchPrograms).toHaveBeenCalledExactlyOnceWith("MTPE-10038");
});

test.each(["administrador", "producto", "marketing", "ventas", "reservas"] as const)("%s reaches both visual library reads through requireRole", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });
  await expect(listLibraryAction({ page: 0 })).resolves.toEqual({ error: "validation" });
  await expect(mediaUsageAction("invalid")).resolves.toEqual({ error: "validation" });
  expect(vi.mocked(requireRole).mock.calls).toEqual([PERMISSIONS["media.read"], PERMISSIONS["media.read"]]);
});

test.each([
  ["GET", "/admin"],
  ["GET", "/admin/x"],
  ["HEAD", "/admin"],
])("redirects %s %s without a session cookie", async (method, path) => {
  const response = await proxy(new NextRequest(new URL(path, "https://example.com"), { method }));

  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("https://example.com/admin/login");
  expect(validateSessionToken).not.toHaveBeenCalled();
});

test.each([
  ["GET", "/admin", "unknown-token"],
  ["GET", "/admin", "expired-token"],
  ["HEAD", "/admin/x", "unknown-token"],
])("redirects %s %s with %s", async (method, path, token) => {
  vi.mocked(validateSessionToken).mockResolvedValueOnce(null);
  const request = new NextRequest(new URL(path, "https://example.com"), { method });
  request.cookies.set(SESSION_COOKIE, token);

  const response = await proxy(request);

  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("https://example.com/admin/login");
  expect(validateSessionToken).toHaveBeenCalledExactlyOnceWith(token);
});

test.each([
  ["GET", "/admin/login", undefined],
  ["GET", "/admin/login", "session-token"],
  ["POST", "/admin", undefined],
  ["POST", "/admin", "session-token"],
])("passes %s %s with session cookie %s", async (method, path, token) => {
  const request = new NextRequest(new URL(path, "https://example.com"), { method });
  if (token) request.cookies.set(SESSION_COOKIE, token);

  const response = await proxy(request);

  expect(response.headers.get("x-middleware-next")).toBe("1");
  expect(validateSessionToken).not.toHaveBeenCalled();
});

test("passes requests with a valid session", async () => {
  vi.mocked(validateSessionToken).mockResolvedValueOnce({ userId: "user-id", role: "administrador" });
  const request = new NextRequest("https://example.com/admin");
  request.cookies.set(SESSION_COOKIE, "session-token");

  const response = await proxy(request);

  expect(response.headers.get("x-middleware-next")).toBe("1");
  expect(validateSessionToken).toHaveBeenCalledExactlyOnceWith("session-token");
});
