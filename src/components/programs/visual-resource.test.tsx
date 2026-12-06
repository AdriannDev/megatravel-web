import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { DetailPhoto } from "./program-detail-sections";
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

test("mounts the sandboxed player after activating play and keeps the external link", () => {
  const setPlayingSource = vi.fn();
  vi.mocked(useState).mockReturnValueOnce([null, setPlayingSource]).mockReturnValueOnce([null, vi.fn()]);
  vi.mocked(useEffect).mockImplementation(() => {});
  vi.mocked(useRef).mockImplementation((current) => ({ current }));

  const tree = VisualResource({ embedUrl });
  const facade = Children.toArray(tree?.props.children).at(-1);
  if (!isValidElement<{ children: ReactNode }>(facade)) throw new Error("Missing playback facade");
  const play = Children.toArray(facade.props.children).at(-1);
  if (!isValidElement<{ onClick: () => void }>(play) || play.type !== "button") throw new Error("Missing play button");
  play.props.onClick();
  expect(setPlayingSource).toHaveBeenCalledWith(embedUrl);

  vi.mocked(useState).mockReturnValueOnce([embedUrl, vi.fn()]);
  const html = renderToStaticMarkup(<VisualResource embedUrl={embedUrl} />);
  expect(html).toContain('<iframe src="https://www.youtube-nocookie.com/embed/abc" title="YouTube"');
  expect(html).toContain('sandbox="allow-scripts allow-same-origin allow-presentation"');
  expect(html).toContain('referrerPolicy="strict-origin-when-cross-origin"');
  expect(html).toContain('loading="lazy"');
  expect(html).toContain("Abrir en YouTube");
});

test("with consent denied leaves the provider link and removes the player even after activation", () => {
  const reset = vi.fn();
  vi.mocked(useState).mockReturnValueOnce([embedUrl, reset]);
  const html = renderToStaticMarkup(<VisualResource embedUrl={embedUrl} embedsAllowed={false} />);
  expect(html).not.toContain("<iframe");
  expect(html).not.toContain("Reproducir");
  expect(html).toContain("Para reproducir este contenido, acepta las cookies de terceros");
  expect(html).toContain("Abrir en YouTube");
  expect(reset).toHaveBeenCalledWith(null);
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

test("uses the supplied dimensions and preloads only the main detail photo", () => {
  const main = { ...photo, width: 1200, height: 800 };
  const thumbnail = { url: "https://cdn.example.com/plaza.webp", alt: "Plaza de Armas", width: 900, height: 600 };
  const html = renderToStaticMarkup(<>
    <DetailPhoto image={main} preload />
    <DetailPhoto image={thumbnail} caption="El centro de Cusco" />
  </>);

  const preloads = html.match(/<link[^>]*rel="preload"[^>]*>/g);
  expect(preloads).toHaveLength(1);
  expect(preloads?.[0]).toContain(encodeURIComponent(main.url));
  expect(html).toMatch(/<img[^>]*alt="Vista de Cusco" width="1200" height="800"[^>]*sizes="\(min-width: 1280px\) 740px,/);
  expect(html).toMatch(/<img[^>]*alt="Plaza de Armas" loading="lazy" width="900" height="600"[^>]*sizes="\(min-width: 1280px\) 144px,/);
  expect(html).toContain('text-web-muted">El centro de Cusco</figcaption>');
});

test.each([embedUrl, "https://cdn.example.com/viaje.mp4", "https://cdn.example.com/viaje.WebM?v=1"])(
  "omits non-image gallery media %s", (url) => {
    expect(renderToStaticMarkup(<DetailPhoto image={{ ...photo, url }} caption="Viaje a Cusco" />)).toBe("");
  },
);

test.each([null, "javascript:alert(1)", "data:video/mp4;base64,AAAA"])("leaves no markup for %s", (url) => {
  expect(renderToStaticMarkup(<VisualResource embedUrl={url} />)).toBe("");
});
