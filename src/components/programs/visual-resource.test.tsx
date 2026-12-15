import { byName, findAll, mountHooks } from "./detail/hook-harness";
import { savePreferences } from "../public/privacy-state";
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
  expect(html).toContain("Reproducir");
  expect(html).toContain("Abrir en YouTube");
  expect(html).toContain(`href="${embedUrl}" target="_blank" rel="noopener noreferrer"`);
});

test("mounts a sandboxed player only on play and removes it when disabled", () => {
  const view = mountHooks(VisualResource, { embedUrl, embedsAllowed: true });
  view.act(byName(view.tree, "Reproducir", "button").props.onClick as () => void);
  const frame = () => findAll(view.tree, (element) => element.type === "iframe")[0];
  expect(frame().props).toMatchObject({
    src: "https://www.youtube-nocookie.com/embed/abc", title: "YouTube", loading: "lazy",
    sandbox: "allow-scripts allow-same-origin allow-presentation", referrerPolicy: "strict-origin-when-cross-origin",
  });
  expect(byName(view.tree, "Abrir en YouTube", "a").props.href).toBe(embedUrl);
  view.render({ embedsAllowed: false });
  expect(frame()).toBeUndefined();
  expect(byName(view.tree, "Para reproducir este contenido, acepta las cookies de terceros", "p")).toBeDefined();
  expect(byName(view.tree, "Abrir en YouTube", "a")).toBeDefined();
  view.render({ embedsAllowed: true });
  expect(frame()).toBeUndefined();
});

test("social consent is per resource, never autoplays and responds to revocation", () => {
  vi.useFakeTimers();
  try {
    const view = mountHooks(VisualResource, { embedUrl: "https://www.instagram.com/p/abc/" });
    const play = (label: string) => view.act(byName(view.tree, label, "button").props.onClick as () => void);
    const frames = () => findAll(view.tree, (el) => el.type === "iframe");
    expect(frames()).toHaveLength(0);
    play("Cargar contenido de Instagram");
    expect(frames()[0].props.title).toBe("Instagram");
    view.render({ embedUrl: "https://www.tiktok.com/@viajes/video/12345" });
    expect(frames()).toHaveLength(0);
    savePreferences({ analytics: false, social: true });
    view.render();
    expect(frames()).toHaveLength(0);
    play("Reproducir TikTok");
    expect(frames()).toHaveLength(1);
    savePreferences({ analytics: false, social: false });
    view.render();
    expect(frames()).toHaveLength(0);
    expect(byName(view.tree, "Cargar contenido de TikTok", "button")).toBeDefined();
  } finally {
    vi.useRealTimers();
  }
});

test("a Facebook post uses its local poster and keeps the provider link before consent", () => {
  const html = renderToStaticMarkup(<VisualResource embedUrl="https://www.facebook.com/viajes/posts/123"
    visualImage={{ url: "/viajes/portada.jpg", alt: "Costa del Egeo" }} />);
  expect(html).toContain('alt="Costa del Egeo"');
  expect(html).toContain("Abrir en Facebook");
  expect(html).toContain("Cargar contenido de Facebook");
  expect(html).not.toMatch(/<iframe|plugins\/post/);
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
