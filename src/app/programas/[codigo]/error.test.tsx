import React, { type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import ProgramError from "./error";

afterEach(() => vi.unstubAllGlobals());

test.each(["#salidas", "#detalle-programa"])("retries the current program while preserving %s", (hash) => {
  const href = `https://megatravel.example/programas/10038${hash}`;
  vi.stubGlobal("window", { location: new URL(href) });
  const retry = vi.fn();
  const view = ProgramError({ retry });
  const markup = renderToStaticMarkup(view);

  expect(markup).toContain("<main");
  expect(markup).toContain("No pudimos cargar el programa");
  expect(markup).toMatch(/<button type="button"[^>]*>Reintentar<\/button>/);

  const button = React.Children.toArray(view.props.children.props.children).find(
    (child): child is ReactElement<{ onClick: () => void }> => React.isValidElement(child) && child.type === "button",
  );
  button?.props.onClick();
  expect(retry).toHaveBeenCalledExactlyOnceWith();
  expect(window.location.href).toBe(href);
});
