import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { VisualResource } from "./visual-resource";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

const embedUrl = "https://youtu.be/abc";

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
  const html = renderToStaticMarkup(<VisualResource embedUrl="javascript:alert(1)"
    visualImage={{ url: "https://cdn.example.com/viaje.jpg", alt: "Vista de Cusco" }} />);
  expect(html).toContain('alt="Vista de Cusco"');
  expect(html).toContain('src="https://cdn.example.com/viaje.jpg"');
  expect(html).not.toContain("javascript:");
});

test("preloads the image only when requested", () => {
  const visualImage = { url: "https://cdn.example.com/viaje.jpg", alt: "Vista de Cusco" };
  const lazy = renderToStaticMarkup(<VisualResource visualImage={visualImage} />);
  const preloaded = renderToStaticMarkup(<VisualResource visualImage={visualImage} preload />);

  expect(lazy).toContain('loading="lazy"');
  expect(lazy).not.toContain('rel="preload"');
  expect(preloaded).toContain(`<link rel="preload" as="image" href="${visualImage.url}"`);
  expect(preloaded).not.toContain('loading="lazy"');
});

test.each([null, "javascript:alert(1)", "data:video/mp4;base64,AAAA"])("leaves no markup for %s", (url) => {
  expect(renderToStaticMarkup(<VisualResource embedUrl={url} />)).toBe("");
});
