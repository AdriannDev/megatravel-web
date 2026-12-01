import { redirect } from "next/navigation";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { verifySession } from "@/lib/auth/dal";
import { metadata } from "./layout";
import { logout } from "./login/actions";
import AdminPage from "./page";

vi.mock("@/lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("./login/actions", () => ({ logout: vi.fn() }));

afterEach(() => vi.resetAllMocks());

test("renders the CMS and wires the logout form after verifying the session", async () => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "producto" });
  const page = await AdminPage();
  const html = renderToStaticMarkup(page);

  expect(verifySession).toHaveBeenCalledOnce();
  expect(html).toContain("<h1>CMS</h1>");
  expect(html).toContain('<button type="submit">Cerrar sesión</button>');
  expect(page.props.children).toContainEqual(
    expect.objectContaining({ type: "form", props: expect.objectContaining({ action: logout }) }),
  );
});

test("propagates the login redirect when the session is invalid", async () => {
  vi.mocked(verifySession).mockImplementation(async () => redirect("/admin/login"));

  await expect(AdminPage()).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/login;") });
});

test("disables indexing across the CMS layout", () => {
  expect(metadata.robots.index).toBe(false);
});
