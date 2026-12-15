import { byName, findAll, mountHooks, textOf } from "./detail/hook-harness";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { VisualResource } from "./visual-resource";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

const embedUrl = "https://youtu.be/abc";
const photo = { url: "https://cdn.example.com/viaje.jpg", alt: "Vista de Cusco" };

test("starts on a local facade with a safe external link", () => {
  const html = renderToStaticMarkup(<VisualResource embedUrl={embedUrl} />);
  expect(html).not.toContain("<iframe");
  expect(html).not.toContain("youtube-nocookie.com");
  expect(html).toContain("Ver video de YouTube");
  expect(html).toContain("Se conectará con YouTube");
  expect(html).toContain("pestaña nueva");
  expect(html).toContain("Ver en YouTube");
  expect(html).toContain(`href="${embedUrl}" target="_blank" rel="noopener noreferrer"`);
});

test("uses a lazy decorative cover only on the program facade", () => {
  const html = renderToStaticMarkup(<VisualResource embedUrl={embedUrl} visualImage={photo} />);
  expect(html).toContain('aria-label="Ver video de YouTube"');
  expect(html).not.toContain("ytimg");
  expect(html).toContain('alt=""');
  expect(html).toContain('loading="lazy"');
  expect(html).toContain('fetchPriority="low"');
  expect(html).toContain(encodeURIComponent(photo.url));
  expect(html).not.toContain('rel="preload"');
});

test.each([
  ["https://www.tiktok.com/@viaje.pe/video/123", "@viaje.pe"],
  ["https://instagram.com/reel/xyz", "Megatravel Perú"],
  ["https://facebook.com/reel/123", "Megatravel Perú"],
  ["https://facebook.com/viajes/videos/123", "@viajes"],
  ["https://youtube.com/shorts/xyz", "Megatravel Perú"],
])("displays a decorative post with account and caption for %s", (url, account) => {
  const html = renderToStaticMarkup(<VisualResource title="Viaje al Colca" embedUrl={url} />);
  expect(html).toContain(account);
  expect(html).toContain("Viaje al Colca");
  expect(html).toMatch(/aspect-ratio:9 \/ 16/);
  expect(html.match(/<button/g)).toHaveLength(1);
  expect(html).not.toMatch(/<iframe|<script|<svg[^>]+tabindex/);
});

test("falls through the optimized thumbnails and program photos to a plain background", () => {
  const ui = mountHooks(VisualResource, { embedUrl: "https://youtube.com/shorts/xyz", visualImage: photo,
    posterUrl: "https://cdn.example.com/hero.jpg", cardUrl: "https://cdn.example.com/card.jpg" });
  const image = () => findAll(ui.tree, (el) => typeof el.props.src === "string")[0];
  for (const name of ["viaje.jpg", "oardefault.jpg", "maxresdefault.jpg", "hqdefault.jpg", "hero.jpg", "card.jpg"]) {
    expect(image().props.src).toContain(name);
    ui.act(image().props.onError as () => void);
  }
  expect(image()).toBeUndefined();
  ui.unmount();
});

test("uses the optimizer for a landscape YouTube thumbnail", () => {
  const html = renderToStaticMarkup(<VisualResource embedUrl={embedUrl} />);
  expect(html).toContain("/_next/image?url=" + encodeURIComponent("https://i.ytimg.com/vi/abc/maxresdefault.jpg"));
  expect(html).not.toContain("oardefault");
});

test("times out after 15 seconds and keeps the external link", () => {
  vi.useFakeTimers();
  try {
    const ui = mountHooks(VisualResource, { embedUrl });
    ui.act(() => (byName(ui.tree, /Ver video/, "button").props.onClick as () => void)());
    ui.act(() => vi.advanceTimersByTime(15000));
    expect(textOf(ui.tree)).toContain("No se pudo cargar el recurso");
    expect(byName(ui.tree, /Ver en YouTube/, "a").props.href).toBe(embedUrl);
    ui.unmount();
  } finally {
    vi.useRealTimers();
  }
});

test("distinguishes Instagram posts from reels", () => {
  const html = renderToStaticMarkup(<VisualResource embedUrl="https://www.instagram.com/p/xyz/" />);
  expect(html).toContain('aria-label="Ver publicación de Instagram"');
  expect(html).toContain("Se conectará con Instagram");
  expect(html).not.toMatch(/<img|<iframe|Ver video|▶/);
});

test.each([
  [embedUrl, "YouTube", "https://www.youtube-nocookie.com/embed/abc", "9 / 16"],
  ["https://youtube.com/shorts/abc", "YouTube", "https://www.youtube-nocookie.com/embed/abc", "9 / 16"],
  ["https://vimeo.com/123", "Vimeo", "https://player.vimeo.com/video/123", "16 / 9"],
  ["https://instagram.com/reel/abc", "Instagram", "https://www.instagram.com/reel/abc/embed/", "9 / 16"],
  ["https://www.tiktok.com/@viaje/video/123", "TikTok", "https://www.tiktok.com/player/v1/123", "9 / 16"],
  ["https://facebook.com/reel/123", "Facebook", "https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Freel%2F123", "9 / 16"],
])("reserves the player area for %s and loads only on demand", (url, provider, src, aspectRatio) => {
  const ui = mountHooks(VisualResource, { embedUrl: url });
  const frame = () => findAll(ui.tree, (el) => el.type === "iframe")[0];
  const area = () => findAll(ui.tree, (el) => (el.props.style as React.CSSProperties)?.aspectRatio === aspectRatio);
  expect(frame()).toBeUndefined();
  expect(area()).toHaveLength(1);
  ui.act(() => (byName(ui.tree, "Ver video de " + provider, "button").props.onClick as () => void)());
  expect(area()).toHaveLength(1);
  expect(frame().props).toMatchObject({ src, title: provider, allowFullScreen: true, loading: "lazy",
    sandbox: "allow-scripts allow-same-origin allow-presentation allow-popups",
    referrerPolicy: "strict-origin-when-cross-origin", allow: expect.stringContaining("fullscreen") });
  expect(textOf(ui.tree)).toContain("Cargando");
  expect(byName(ui.tree, "Ver en " + provider + " (se abre en una pestaña nueva)", "a").props.href).toBe(url);
  ui.act(frame().props.onLoad as () => void);
  expect(textOf(ui.tree)).not.toContain("Cargando");
  ui.act(() => (byName(ui.tree, /Cerrar/, "button").props.onClick as () => void)());
  expect(frame()).toBeUndefined();
  ui.unmount();
});

test("retains the alternative on failure and forgets consent across sources and revocation", () => {
  const ui = mountHooks(VisualResource, { embedUrl, embedsAllowed: true });
  const start = () => ui.act(() => (byName(ui.tree, /Ver video/, "button").props.onClick as () => void)());
  const frame = () => findAll(ui.tree, (el) => el.type === "iframe")[0];
  start();
  ui.act(frame().props.onError as () => void);
  expect(textOf(ui.tree)).toContain("No se pudo cargar el recurso");
  expect(byName(ui.tree, /Ver en YouTube/, "a").props.href).toBe(embedUrl);
  expect(frame()).toBeUndefined();
  start();
  ui.render({ embedsAllowed: false });
  expect(frame()).toBeUndefined();
  expect(textOf(ui.tree)).toContain("acepta las cookies");
  ui.render({ embedsAllowed: true });
  expect(frame()).toBeUndefined();
  start();
  ui.render({ embedUrl: "https://vimeo.com/123" });
  expect(frame()).toBeUndefined();
  ui.unmount();
});

test("uses native MP4 controls without preloading", () => {
  const html = renderToStaticMarkup(<VisualResource embedUrl="https://cdn.example.com/viaje.mp4" embedsAllowed={false} />);
  expect(html).toContain('<video aria-label="Video MP4" controls="" preload="none"');
  expect(html).not.toContain("<iframe");
});

test("falls back to a supplied image when the embed URL is invalid", () => {
  const html = renderToStaticMarkup(<VisualResource embedUrl="javascript:alert(1)" visualImage={photo} />);
  expect(html).toContain('alt="Vista de Cusco"');
  expect(html).toContain(`/_next/image?url=${encodeURIComponent(photo.url)}`);
  expect(html).toContain('width="640" height="360"');
  expect(html).toContain('sizes="(min-width: 1280px) 1248px, calc(100vw - 2rem)"');
  expect(html).not.toContain("javascript:");
});

test.each([null, "javascript:alert(1)", "data:video/mp4;base64,AAAA"])("leaves no markup for %s", (url) => {
  expect(renderToStaticMarkup(<VisualResource embedUrl={url} />)).toBe("");
});
