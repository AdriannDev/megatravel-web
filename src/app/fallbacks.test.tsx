import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { byName } from "../components/programs/detail/hook-harness";
import AdminError from "./admin/error";
import AdminNotFound from "./admin/not-found";
import PublicError from "./error";
import GlobalError from "./global-error";
import NotFound from "./not-found";

test.each([
  { page: "web", ErrorPage: PublicError, title: "No pudimos cargar la página" },
  { page: "Panel", ErrorPage: AdminError, title: "No pudimos cargar esta sección" },
  { page: "global", ErrorPage: GlobalError, title: "No pudimos cargar la página" },
])("$page retries the failed page without exposing internal details", ({ ErrorPage, title }) => {
  const retry = vi.fn();
  const error = Object.assign(new Error("internal failure"), { digest: "private-digest" });
  const props = { error, retry };
  const view = ErrorPage(props);
  const html = renderToStaticMarkup(view);

  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html).toContain(`>${title}</h1>`);
  expect(html).not.toContain(error.message);
  expect(html).not.toContain(error.digest);
  expect(html).not.toContain("CMS");
  expect(html).toMatch(/<button [^>]*>Reintentar<\/button>/);
  expect(retry).not.toHaveBeenCalled();
  (byName(view, "Reintentar", "button").props.onClick as () => void)();
  expect(retry).toHaveBeenCalledExactlyOnceWith();
});

test("the global error replaces the root document in Spanish", () => {
  const html = renderToStaticMarkup(<GlobalError retry={vi.fn()} />);
  expect(html).toContain('<html lang="es-PE">');
  expect(html).toContain("<body");
});

test("a failed Panel section offers help and a link back to the Panel", () => {
  const html = renderToStaticMarkup(<AdminError retry={vi.fn()} />);
  expect(html).toMatch(/<p\b[^>]*>[^<]+<\/p>/);
  expect(html).toMatch(/<a [^>]*href="\/admin"[^>]*>Volver al Panel<\/a>/);
});

test("a failed public page offers a link home in the public shell", () => {
  const html = renderToStaticMarkup(<PublicError retry={vi.fn()} />);
  expect(html).toContain("Megatravel");
  expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Volver al inicio<\/a>/);
});

test("the public 404 offers the catalogue in the public shell", () => {
  const html = renderToStaticMarkup(<NotFound />);
  expect(html).toContain("Megatravel");
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html).toContain(">No encontramos esta página</h1>");
  expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Ver catálogo<\/a>/);
});

test("the Panel 404 offers a way back without revealing access or existence", () => {
  const html = renderToStaticMarkup(<AdminNotFound />);
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html).toContain(">No encontramos esta sección o registro</h1>");
  expect(html).not.toMatch(/permisos|acceso denegado|no existe|CMS/i);
  expect(html).toMatch(/<a [^>]*href="\/admin"[^>]*>Volver al Panel<\/a>/);
});
