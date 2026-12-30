import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { changeRequiredPasswordAction } from "./actions";
import PasswordChangePage from "./page";
import { submitPassword } from "./password-change-form";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../login/actions", () => ({ logout: vi.fn() }));
vi.mock("./actions", () => ({ changeRequiredPasswordAction: vi.fn() }));

test("guards the required change and offers a way to sign out", async () => {
  const html = renderToStaticMarkup(await PasswordChangePage());
  expect(verifySession).toHaveBeenCalledExactlyOnceWith({ passwordChangeOnly: true });
  expect(html.match(/type="password"/g)).toHaveLength(2);
  expect(html.match(/autoComplete="new-password"/g)).toHaveLength(2);
  for (const label of ['name="password"', 'name="confirmation"', "15 a 1024 caracteres", "Guardar contraseña", "Cerrar sesión"]) {
    expect(html).toContain(label);
  }
});

test.each([[14, 14, "length"], [1025, 1025, "length"], [15, 16, "confirmation"]] as const)(
  "flags invalid fields locally (%i and %i)", async (length, confirmation, error) => {
    const data = new FormData();
    data.set("password", "x".repeat(length));
    data.set("confirmation", "x".repeat(confirmation));
    expect(await submitPassword(undefined, data)).toBe(error);
    expect(changeRequiredPasswordAction).not.toHaveBeenCalled();
  },
);

test.each(["validation", "conflict"] as const)("reports %s without returning credentials", async (error) => {
  const data = new FormData();
  data.set("password", "x".repeat(15));
  data.set("confirmation", data.get("password")!);
  vi.mocked(changeRequiredPasswordAction).mockResolvedValueOnce({ error });
  expect(await submitPassword(undefined, data)).toBe(error);
  expect(changeRequiredPasswordAction).toHaveBeenCalledWith(undefined, data);
});
