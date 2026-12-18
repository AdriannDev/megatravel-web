import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PromoVideo } from "./promo-popup";

test("a social promotion uses the consent facade and respects the preview guard", () => {
  const media = { kind: "video", url: "https://youtu.be/abc", alt: "Viaje de prueba" } as const;
  const html = renderToStaticMarkup(<PromoVideo media={media} title="Viaje de prueba" />);
  expect(html).toContain("Reproducir");
  expect(html).not.toMatch(/<video|<iframe/);
  const preview = renderToStaticMarkup(<PromoVideo media={media} title="Viaje de prueba" embedsAllowed={false} />);
  expect(preview).toContain("Abrir en YouTube");
  expect(preview).not.toMatch(/<video|<iframe|Reproducir/);
});
