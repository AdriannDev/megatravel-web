import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PromoVideo } from "./promo-popup";

test("a social promotion uses the consent facade and respects the preview guard", () => {
  const media = { kind: "video", url: "https://www.instagram.com/p/abc/", alt: "Grecia" } as const;
  const html = renderToStaticMarkup(<PromoVideo media={media} title="Grecia" />);
  expect(html).toContain("Cargar contenido de Instagram");
  expect(html).not.toMatch(/<video|<iframe/);
  const preview = renderToStaticMarkup(<PromoVideo media={media} title="Grecia" embedsAllowed={false} />);
  expect(preview).toContain("Abrir en Instagram");
  expect(preview).not.toMatch(/<video|<iframe|Cargar contenido/);
});
