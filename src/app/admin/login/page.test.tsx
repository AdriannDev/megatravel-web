import { useActionState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SESSION_COOKIE, validateSessionToken } from "@/lib/auth/session";
import { metadata } from "../layout";
import { login } from "./actions";
import LoginForm from "./login-form";
import LoginPage from "./page";

vi.mock("next/font/google", () => ({ DM_Sans: () => ({ variable: "" }), Manrope: () => ({ variable: "" }) }));

const getCookie = vi.fn();

vi.mock("next/headers", () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock("@/lib/auth/session", () => ({
  SESSION_COOKIE: "__Host-session",
  PASSWORD_CHANGE_PATH: "/admin/cambiar-contrasena",
  validateSessionToken: vi.fn(),
}));
vi.mock("./actions", () => ({ login: vi.fn() }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useActionState: vi.fn(),
}));

const useLoginActionState = vi.mocked(useActionState<Awaited<ReturnType<typeof login>>, FormData>);

beforeEach(() => {
  useLoginActionState.mockReturnValue([undefined, vi.fn(), false]);
});

afterEach(() => vi.resetAllMocks());

test("renders the public noindex login with labeled fields and the login action", async () => {
  const html = renderToStaticMarkup(await LoginPage());

  expect(getCookie).toHaveBeenCalledWith(SESSION_COOKIE);
  expect(validateSessionToken).not.toHaveBeenCalled();
  expect(metadata.robots.index).toBe(false);
  expect(html).toContain("<h1>Iniciar sesión</h1>");
  expect(html).toContain('<label for="email">Email</label>');
  expect(html).toMatch(/<input[^>]+id="email"[^>]+autocomplete="username"[^>]+required/i);
  expect(html).toContain('<label for="password">Contraseña</label>');
  expect(html).toMatch(/<input[^>]+id="password"[^>]+autocomplete="current-password"[^>]+required/i);
  expect(html).not.toContain('role="alert"');
  expect(useLoginActionState).toHaveBeenCalledWith(login, undefined);
});

test("redirects an authenticated visitor to the CMS", async () => {
  getCookie.mockReturnValue({ value: "valid-token" });
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role: "marketing" });

  await expect(LoginPage()).rejects.toMatchObject({ digest: expect.stringContaining(";/admin;") });
  expect(validateSessionToken).toHaveBeenCalledWith("valid-token");
});

test("redirects a visitor with a temporary login straight to password change", async () => {
  getCookie.mockReturnValue({ value: "temp-token" });
  const restricted = { userId: "user", role: "marketing", mustChangePassword: true } as const;
  vi.mocked(validateSessionToken).mockResolvedValue(restricted);

  await expect(LoginPage()).rejects.toMatchObject({
    digest: expect.stringContaining(";/admin/cambiar-contrasena;"),
  });
});

test("renders the login when the session cookie is invalid", async () => {
  getCookie.mockReturnValue({ value: "invalid-token" });
  vi.mocked(validateSessionToken).mockResolvedValue(null);

  expect(renderToStaticMarkup(await LoginPage())).toContain("<h1>Iniciar sesión</h1>");
  expect(validateSessionToken).toHaveBeenCalledWith("invalid-token");
});

test("propagates unexpected session errors", async () => {
  const error = new Error("Session lookup failed");
  getCookie.mockReturnValue({ value: "session-token" });
  vi.mocked(validateSessionToken).mockRejectedValue(error);

  await expect(LoginPage()).rejects.toBe(error);
});

test.each([
  ["VALIDATION_ERROR", "Escribe un email y una contraseña válidos."],
  ["INVALID_CREDENTIALS", "El email o la contraseña no son correctos."],
] as const)("announces %s with the contracted message", (error, message) => {
  useLoginActionState.mockReturnValue([{ error }, vi.fn(), false]);

  expect(renderToStaticMarkup(<LoginForm />)).toContain(`<p role="alert">${message}</p>`);
});

test("disables the submit button while the action is pending", () => {
  useLoginActionState.mockReturnValue([undefined, vi.fn(), true]);

  expect(renderToStaticMarkup(<LoginForm />)).toMatch(/<button[^>]+disabled/);
});
