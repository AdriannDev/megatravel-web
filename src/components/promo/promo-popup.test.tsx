import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks } from "../programs/detail/hook-harness";
import { PromoPlayer } from "./promo-player";
import { PromoVideo } from "./promo-popup";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

test("a social promotion offers playback and an external link before loading the player", () => {
  const media = { kind: "video", url: "https://youtu.be/abc", alt: "Viaje de prueba" } as const;
  const html = renderToStaticMarkup(<PromoVideo media={media} title="Viaje de prueba" />);
  expect(html).toContain("Reproducir");
  expect(html).not.toMatch(/<video|<iframe/);
  expect(html).toContain("Abrir en YouTube");
});

test("resets a playing promotion when switching videos", () => {
  const source = "https://youtu.be/abc";
  const preview = "https://www.youtube-nocookie.com/embed/abc";
  const ui = mountHooks(PromoPlayer, { source, provider: "YouTube", preview });
  const frames = () => findAll(ui.tree, (element) => element.type === "iframe");
  expect(frames()).toHaveLength(0);
  ui.act(byName(ui.tree, "Reproducir", "button").props.onClick as () => void);
  expect(frames().map((frame) => frame.props.src)).toEqual([preview]);
  ui.render({ source: "https://youtu.be/xyz", preview: "https://www.youtube-nocookie.com/embed/xyz" });
  expect(frames()).toHaveLength(0);
  ui.render({ source, preview });
  expect(frames()).toHaveLength(0);
  expect(byName(ui.tree, "Reproducir", "button")).toBeDefined();
  ui.unmount();
});
