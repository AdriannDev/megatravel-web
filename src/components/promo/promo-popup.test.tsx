import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks } from "../programs/detail/hook-harness";
import { savePreferences } from "../public/privacy-state";
import { PromoPlayer } from "./promo-player";
import { PromoVideo } from "./promo-popup";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

test("a social promotion uses the consent facade and respects the preview guard", () => {
  const media = { kind: "video", url: "https://youtu.be/abc", alt: "Viaje de prueba" } as const;
  const html = renderToStaticMarkup(<PromoVideo media={media} title="Viaje de prueba" />);
  expect(html).toContain("Reproducir");
  expect(html).not.toMatch(/<video|<iframe/);
  const preview = renderToStaticMarkup(<PromoVideo media={media} title="Viaje de prueba" embedsAllowed={false} />);
  expect(preview).toContain("Abrir en YouTube");
  expect(preview).not.toMatch(/<video|<iframe|Reproducir/);
});

test("unmounts a playing YouTube promotion when social consent is revoked", () => {
  vi.useFakeTimers();
  try {
    savePreferences({ analytics: false, social: true });
    const preview = "https://www.youtube-nocookie.com/embed/abc";
    const ui = mountHooks(PromoPlayer, { source: "https://youtu.be/abc", provider: "YouTube", preview });
    const frames = () => findAll(ui.tree, (element) => element.type === "iframe");
    expect(frames()).toHaveLength(0);
    ui.act(byName(ui.tree, "Reproducir", "button").props.onClick as () => void);
    expect(frames().map((frame) => frame.props.src)).toEqual([preview]);

    savePreferences({ analytics: false, social: false });
    ui.render();
    expect(frames()).toHaveLength(0);
    expect(byName(ui.tree, "Reproducir", "button")).toBeDefined();
    ui.unmount();
  } finally {
    vi.useRealTimers();
  }
});
