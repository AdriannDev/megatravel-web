import React, { useEffect, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { HomeHeroBanner } from "./home-hero-banner";
import { PromoBannerStrip } from "./promo-banner-strip";
import { PromoCarousel, PromoCountdown, PromoPopup, PromoVideo } from "./promo-popup";

vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useEffect: vi.fn(react.useEffect), useId: vi.fn(react.useId),
    useRef: vi.fn(react.useRef), useState: vi.fn(react.useState) };
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const first = {
  id: "primera", slot: "fin_catalogo" as const, alt: "Cusco", title: "Promoción Cusco", subtitle: "Salidas confirmadas",
  linkUrl: "/programas/10038", updatedAt: new Date("2026-12-01T12:00:00Z"), countdownEndsAt: null,
  media: { kind: "image" as const, url: "/cusco.webp", alt: "Montañas de Cusco" },
};
const second = { ...first, id: "segunda", title: "Promoción Paracas", media: { ...first.media, url: "/paracas.webp" } };

test("omits all three blocks when their slot has no active banners", () => {
  expect(renderToStaticMarkup(<>
    <HomeHeroBanner banners={[]} /><PromoBannerStrip banners={[]} /><PromoPopup banners={[]} />
  </>)).toBe("");
});

test("renders the first hero artwork with preload and navigation for multiple banners", () => {
  const html = renderToStaticMarkup(<HomeHeroBanner banners={[first, second]} />);
  expect(html.match(/rel="preload"/g)).toHaveLength(1);
  expect(html).toContain("Promoción 1 de 2: Promoción Cusco");
  expect(html).toContain('aria-label="Banner anterior"');
  expect(html).toContain('aria-label="Banner siguiente"');
  expect(html).toContain("Pausar carrusel");
  expect(html).not.toContain("paracas.webp");
  expect(renderToStaticMarkup(<HomeHeroBanner banners={[first]} />)).not.toContain("Banner siguiente");
  const mobile = renderToStaticMarkup(<HomeHeroBanner banners={[{ ...first, mobileMedia: second.media }]} />);
  expect(mobile).toMatch(/<source media="\(max-width: 760px\)"[^>]*paracas/);
});

test("limits the desktop preload and image to wide screens when the hero has no mobile artwork", () => {
  const html = renderToStaticMarkup(<HomeHeroBanner banners={[first]} />);
  expect(html).toMatch(/<link [^>]*media="\(width &gt; 760px\)"[^>]*cusco/);
  expect(html).toMatch(/<source media="\(width &gt; 760px\)"[^>]*cusco/);
  expect(html).not.toMatch(/<img [^>]*cusco\.webp/);
});

test("counts only mobile images, including the mobile alternative of a video", () => {
  const video = { ...first, id: "video", media: { ...first.media, kind: "video" as const, url: "/video.mp4" } };
  const html = renderToStaticMarkup(<HomeHeroBanner banners={[
    first, { ...video, mobileMedia: { ...first.media, url: "/movil.webp" } }, { ...second, mobileMedia: second.media },
  ]} />);
  expect(html).toMatch(/<source media="\(max-width: 760px\)"[^>]*movil/);
  expect(html).toContain("Promoción 1 de 2: Promoción Cusco");
  expect(html).toContain("Promoción 1 de 3: Promoción Cusco");
  expect(html).not.toContain("<video");
});

test("keeps uploaded video on demand and does not preload the following image", () => {
  const video = { ...first, media: { ...first.media, kind: "video" as const, url: "/cusco.webm" } };
  const html = renderToStaticMarkup(<HomeHeroBanner banners={[video, second]} />);
  expect(html).toContain('controls="" preload="none"');
  expect(html).not.toContain('rel="preload"');
});

test("keeps the external player behind consent and preserves both destinations", () => {
  const external = { ...first, media: { ...first.media, kind: "video" as const, url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ" } };
  const blocked = renderToStaticMarkup(<HomeHeroBanner banners={[external]} embedsAllowed={false} />);
  expect(blocked).toContain("Para reproducir este contenido, acepta las cookies de terceros");
  expect(blocked).toContain("Abrir en YouTube");
  expect(blocked).toContain('aria-label="Ver promoción: Promoción Cusco"');
  expect(blocked).not.toContain("<iframe");
  const allowed = renderToStaticMarkup(<HomeHeroBanner banners={[external]} />);
  expect(allowed).toContain(">Reproducir</button>");
  expect(allowed).not.toContain("<iframe");
});

test("keeps the white 16:9 promotion player separate from the program facade", () => {
  const media = { kind: "video" as const, alt: "", url: "https://youtu.be/abc" };
  const html = renderToStaticMarkup(<PromoVideo media={media} title={first.title} />);
  expect(html).toContain("border-web-border bg-web-surface p-4");
  expect(html).toContain("grid aspect-video place-items-center rounded-lg border border-web-border");
  expect(html).toContain(">Reproducir</button>");
  expect(html).not.toMatch(/bg-home-navy|Se conectará|conexión|Cerrar|<iframe|<img/);
});

test.each([
  ["https://www.youtu.be/ab_C-1", "https://www.youtube-nocookie.com/embed/ab_C-1"],
  ["https://m.youtube.com/watch?v=abc", "https://www.youtube-nocookie.com/embed/abc"],
  ["https://www.youtube.com/shorts/abc", "https://www.youtube-nocookie.com/embed/abc"],
  ["https://vimeo.com/123", "https://player.vimeo.com/video/123"],
  ["https://player.vimeo.com/video/123?h=abcdef1234", "https://player.vimeo.com/video/123"],
])("plays %s with the original promotion URL and iframe attributes", (url, preview) => {
  vi.mocked(useState).mockReturnValueOnce([null, vi.fn()]).mockReturnValueOnce([{ key: url, revision: 0 }, vi.fn()]);
  const html = renderToStaticMarkup(<PromoVideo media={{ kind: "video", alt: "", url }} title={first.title} />);
  expect(html).toContain(`<iframe src="${preview}"`);
  expect(html).toContain('width="640" height="360" sandbox="allow-scripts allow-same-origin allow-presentation"');
  expect(html).toContain('referrerPolicy="strict-origin-when-cross-origin" loading="lazy" allowFullScreen=""');
  expect(html).not.toMatch(/Cerrar|Reproducir| allow="/);
});

test.each([
  "https://www.instagram.com/reel/abc/", "https://www.tiktok.com/@demo/video/123",
  "https://www.facebook.com/reel/123", "https://vimeo.com/123/abcdef1234", "https://example.org/video.mp4",
])("keeps the native promotion path for %s", (url) => {
  const html = renderToStaticMarkup(<PromoVideo media={{ kind: "video", alt: "", url }} title={first.title} />);
  expect(html).toContain(`<video src="${url}"`);
  expect(html).not.toMatch(/Reproducir|<iframe/);
});

test("shows at most two ordered pieces and only includes a deadline before the grid", () => {
  const deadline = new Date("2026-12-07T05:00:00Z");
  const html = renderToStaticMarkup(<PromoBannerStrip banners={[
    { ...first, countdownEndsAt: deadline }, { ...second, slot: "fin_catalogo_contador", countdownEndsAt: deadline },
    { ...first, id: "tercera", title: "Oculta" },
  ]} />);
  expect(html.indexOf(first.title)).toBeLessThan(html.indexOf(second.title));
  expect(html).not.toContain("Oculta");
  expect(html.match(/<time /g)).toHaveLength(1);
  expect(html).toContain("America/Lima");
  expect(html).not.toMatch(/bg-gradient|home-backdrop/);
  expect(html).toMatch(/<p class="[^"]*bg-home-surface[^"]*">Salidas confirmadas/);
});

test("Task 2 P2: keeps the end-of-catalog pair at 1.4fr / 1fr down to 530 px, as the prototype", () => {
  const html = renderToStaticMarkup(<PromoBannerStrip banners={[first, second]} />);
  expect(html).toContain("min-[531px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]");
  expect(html).toMatch(/aspect-\[1\.4\].*aspect-square/);
  expect(html).not.toContain("@min-[861px]");
});

test("counts the final second, clamps at zero and stops scheduling ticks", () => {
  vi.useFakeTimers();
  const end = Date.now() + 1000;
  const setRemaining = vi.fn();
  vi.mocked(useState).mockReturnValueOnce([null, setRemaining]);
  vi.mocked(useEffect).mockImplementationOnce((effect) => { effect(); });
  PromoCountdown({ end });
  vi.advanceTimersByTime(0);
  expect(setRemaining).toHaveBeenLastCalledWith(1);
  vi.advanceTimersByTime(2000);
  expect(setRemaining.mock.calls).toEqual([[1], [0]]);
  expect(vi.getTimerCount()).toBe(0);
  vi.mocked(useState).mockReturnValueOnce([0, setRemaining]);
  vi.mocked(useEffect).mockImplementationOnce(() => {});
  expect(renderToStaticMarkup(PromoCountdown({ end }))).toBe("");
});

test.each([false, true])("respects reduced motion (%s) while keeping manual navigation", (matches) => {
  vi.useFakeTimers();
  const update = vi.fn();
  vi.stubGlobal("window", { matchMedia: () => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }) });
  vi.mocked(useRef).mockReturnValueOnce({ current: null });
  vi.mocked(useState).mockReturnValueOnce([0, update]).mockReturnValueOnce([false, vi.fn()]);
  vi.mocked(useEffect).mockImplementationOnce((effect) => { effect(); });
  const carousel = PromoCarousel({ titles: ["A", "B"], slides: ["A", "B"], interval: 6000, overlay: true });
  vi.advanceTimersByTime(6000);
  expect(update).toHaveBeenCalledTimes(matches ? 0 : 1);
  if (React.isValidElement<{ children: React.JSX.Element[] }>(carousel)) carousel.props.children[1].props.children[0].props.onClick();
  expect(update.mock.lastCall?.[0](0)).toBe(1);
});

test.each(["javascript:alert(1)", "//example.com", "/\\example.com"])("drops unsafe links from all blocks: %s", (linkUrl) => {
  const banner = { ...first, linkUrl };
  const html = renderToStaticMarkup(<>
    <HomeHeroBanner banners={[banner]} /><PromoBannerStrip banners={[banner]} /><PromoPopup banners={[banner]} />
  </>);
  expect(html).not.toContain("<a href=");
  expect(html).toContain('role="dialog"');
  expect(html).toContain("Cerrar promoción");
});

const popupSlides = ([1, 2, 3] as const).map((position) => ({
  position, media: { ...first.media, url: `/foto-${position}.png`, alt: `Foto ${position}`, width: 960, height: 540 },
  eyebrow: "Antetítulo de prueba", title: "Título de prueba", message: "Mensaje de prueba",
  linkUrl: `/programas/${position}`, buttonLabel: null,
}));

test.each(["solo_imagen", "carrusel"] as const)("fills the %s popup with a linked image and a floating close button", (popupFormat) => {
  const html = renderToStaticMarkup(<PromoPopup banners={[{ ...first, popupFormat, slides: popupSlides }]} />);
  expect(html).toContain('class="object-cover"');
  expect(html).not.toMatch(/bg-home-surface|object-contain|Pausar carrusel|Reanudar carrusel|Banner anterior|Banner siguiente/);
  expect(html).toMatch(/<button[^>]*aria-label="Cerrar"[^>]*absolute[^>]*size-11/);
  expect(html).not.toContain("bg-home-blue");
  expect(html).not.toContain("de prueba");
  const href = popupFormat === "carrusel" ? popupSlides[0].linkUrl : first.linkUrl;
  expect(html).toContain(`<a href="${href}"`);
  expect(html).toMatch(/<a [^>]*>[^]*<img [^]*<\/a>/);
});

test("keeps the text popup content", () => {
  const html = renderToStaticMarkup(<PromoPopup banners={[{ ...first, popupFormat: "texto", media: null }]} />);
  expect(html).toContain(first.title);
  expect(html).toContain(first.subtitle);
  expect(html).toContain(`href="${first.linkUrl}"`);
});

test.each(["texto", "solo_imagen", "carrusel"] as const)("uses a contrasting close button on %s", (popupFormat) => {
  const html = renderToStaticMarkup(<PromoPopup banners={[{ ...first, popupFormat, slides: popupSlides }]} />);
  const close = html.match(/<button[^>]*aria-label="Cerrar".*?class="(.*?)"/)?.[1]?.split(" ");
  expect(close).toEqual(expect.arrayContaining([
    "size-11", "rounded-full", "cursor-pointer", "bg-home-ink/85", "hover:bg-home-ink", "text-white", "focus-visible:outline-2",
  ]));
});

test.each([false, true])("rotates the popup every second unless hovered, focused or reduced motion (%s)", (matches) => {
  vi.useFakeTimers();
  const popup = PromoPopup({ banners: [{ ...first, popupFormat: "carrusel", slides: popupSlides }] })!;
  vi.mocked(useRef).mockReturnValueOnce({ current: null });
  vi.mocked(useState).mockReturnValueOnce(["open", vi.fn()]);
  vi.mocked(useEffect).mockImplementationOnce(() => {});
  const dialog = popup.type(popup.props);
  const carousel = React.Children.toArray(dialog.props.children).find((child) =>
    React.isValidElement(child) && child.type === PromoCarousel);
  if (!React.isValidElement<React.ComponentProps<typeof PromoCarousel>>(carousel)) throw new Error("Missing carousel");
  const update = vi.fn();
  const interaction = vi.fn().mockReturnValue(false);
  vi.stubGlobal("window", { matchMedia: () => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }) });
  vi.mocked(useRef).mockReturnValueOnce({ current: { matches: interaction } });
  vi.mocked(useState).mockReturnValueOnce([0, update]).mockReturnValueOnce([false, vi.fn()]);
  vi.mocked(useEffect).mockImplementationOnce((effect) => { effect(); });
  PromoCarousel(carousel.props);
  expect(vi.getTimerCount()).toBe(matches ? 0 : 1);
  vi.advanceTimersByTime(999);
  expect(update).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  if (!matches) {
    expect(update.mock.lastCall?.[0](0)).toBe(1);
    expect(interaction).toHaveBeenCalledWith(":hover, :focus-within");
  }
  interaction.mockReturnValue(true);
  vi.advanceTimersByTime(4000);
  expect(update).toHaveBeenCalledTimes(matches ? 0 : 1);
});

test("focuses the dialog on opening and keeps Tab navigation inside it", () => {
  vi.useFakeTimers();
  const dom = { activeElement: null as object | null, visibilityState: "visible", querySelector: () => null, addEventListener: vi.fn() };
  vi.stubGlobal("document", dom);
  function focus(this: object) { dom.activeElement = this; }
  const close = { focus };
  const link = { focus };
  const modal = { showModal: vi.fn(), focus, querySelectorAll: () => [close, link] };
  const popup = PromoPopup({ banners: [first] })!;
  vi.mocked(useRef).mockReturnValueOnce({ current: modal });
  vi.mocked(useState).mockReturnValueOnce(["pending", vi.fn()]);
  vi.mocked(useEffect).mockImplementationOnce((effect) => { effect(); });
  const dialog = popup.type(popup.props);
  vi.advanceTimersByTime(0);
  expect(document.activeElement).toBe(modal);
  expect(dialog.props.tabIndex).toBe(-1);
  expect(dialog.props.className).toContain("outline-none");
  const tab = { key: "Tab", currentTarget: modal, preventDefault: vi.fn() };
  dialog.props.onKeyDown(tab);
  expect(document.activeElement).toBe(close);
  dialog.props.onKeyDown({ ...tab, shiftKey: true });
  expect(document.activeElement).toBe(link);
  dialog.props.onKeyDown(tab);
  expect(document.activeElement).toBe(close);
});

test("delays opening, handles Escape and suppresses the same revision in the session", () => {
  vi.useFakeTimers();
  const showModal = vi.fn();
  const session = new Map<string, string>();
  const setState = vi.fn();
  vi.stubGlobal("window", { sessionStorage: { getItem: session.get.bind(session), setItem: session.set.bind(session) } });
  vi.stubGlobal("document", { visibilityState: "visible", querySelector: () => null, addEventListener: vi.fn() });
  const mount = (banner = first) => {
    const popup = PromoPopup({ banners: [{ ...banner, popupDelaySeconds: 2 }] })!;
    vi.mocked(useRef).mockReturnValueOnce({ current: { showModal, focus: vi.fn() } });
    vi.mocked(useState).mockReturnValueOnce(["pending", setState]);
    vi.mocked(useEffect).mockImplementationOnce((effect) => { effect(); });
    return popup.type(popup.props);
  };

  const dialog = mount();
  expect(showModal).not.toHaveBeenCalled();
  vi.advanceTimersByTime(2000);
  expect(showModal).toHaveBeenCalledTimes(1);
  const preventDefault = vi.fn();
  dialog.props.onCancel({ preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
  expect(setState).toHaveBeenNthCalledWith(1, "open");
  expect(setState).toHaveBeenNthCalledWith(2, "dismissed");
  mount();
  vi.advanceTimersByTime(2000);
  expect(showModal).toHaveBeenCalledTimes(1);
  mount({ ...first, updatedAt: new Date("2026-12-02T12:00:00Z") });
  vi.advanceTimersByTime(2000);
  expect(showModal).toHaveBeenCalledTimes(2);
});
