import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { homeDemoBlogPosts } from "../../lib/content/home-demo";
import { MegaBlogSection } from "./mega-blog-section";

const thumbnail = "https://media.example/mega-blog/cusco.webp";
const posts = Array.from({ length: 7 }, (_, index) => ({
  guid: String(index),
  title: `Destino ${index}`,
  summary: "Guía de viaje",
  category: "Perú",
  articleUrl: `https://www.megatravel.pe/es/blog/post/${index}`,
  publishedAt: new Date("2026-11-27T00:00:00Z"),
  imageUrl: thumbnail,
}));

test("renders the reference heading, toolbar and up to six cards in the received order", () => {
  const markup = renderToStaticMarkup(<MegaBlogSection posts={posts} />);

  expect(markup).toMatch(/<section aria-labelledby="megablog-title" aria-roledescription="carrusel"/);
  expect(markup).toContain(">MEGA BLOG</p>");
  expect(markup).toMatch(/<h2 id="megablog-title"[^>]*font-normal[^>]*>Ideas que inspiran mejores viajes<\/h2>/);
  expect(markup).toContain("Conoce las novedades, destinos y oportunidades que Mega Travel tiene para tus pasajeros.");
  expect(markup).toMatch(/<a href="https:\/\/www\.megatravel\.pe\/es\/blog" target="_blank" rel="noopener noreferrer"[^>]*>Ver todos los artículos <svg[^>]*>.*?<\/svg><span class="sr-only">, abre otra pestaña<\/span><\/a>/);
  expect(markup).toMatch(/role="status"[^>]*>Artículos 1–3 de 6<\/span>/);
  expect(markup).toMatch(/<button type="button" aria-label="Ver artículos anteriores" aria-controls="megablog-track" disabled=""/);
  expect(markup).toMatch(/<button type="button" aria-label="Ver artículos siguientes" aria-controls="megablog-track" disabled=""/);
  expect(markup).toMatch(/id="megablog-track" tabindex="0" role="group" aria-label="Artículos de Mega Blog\. Usa las flechas/);
  expect(markup).toMatch(/auto-cols-\[calc\(\(100%-40px\)\/3\)\].*snap-x snap-mandatory.*max-\[901px\]:auto-cols-\[calc\(\(100%-20px\)\/2\)\] max-\[641px\]:auto-cols-\[100%\]/);
  expect([...markup.matchAll(/<h3[^>]*line-clamp-3[^>]*>([^<]+)<\/h3>/g)].map(([, title]) => title))
    .toEqual(posts.slice(0, 6).map(({ title }) => title));
  expect(markup).toContain('aria-roledescription="diapositiva" aria-label="1 de 6"');
  expect(markup).not.toContain("Guía de viaje");
  expect(markup).toMatch(/uppercase">Perú<\/span>/);
  expect(markup).toMatch(/<time dateTime="2026-11-27"[^>]*><svg[^>]*>.*?<\/svg>27 nov, 2026<\/time>/);
  expect(markup).toMatch(/<img alt=""[^>]*data-nimg="fill"/);
  expect(markup).toContain(`/_next/image?url=${encodeURIComponent(thumbnail)}`);
  expect(markup).toContain(`<a href="${posts[0].articleUrl}" target="_blank" rel="noopener noreferrer" aria-label="Destino 0, abre el artículo en otra pestaña"`);
  expect(markup).toMatch(/>Leer artículo <svg[^>]*>.*?<\/svg><\/span>/);
});

test("omits the entire section without articles", () => {
  expect(renderToStaticMarkup(<MegaBlogSection posts={[]} />)).toBe("");
});

test("excludes articles with unsafe links and fills their places with later valid articles", () => {
  const unsafe = { ...posts[0], title: "Destino inseguro", articleUrl: "javascript:alert(1)" };

  const markup = renderToStaticMarkup(<MegaBlogSection posts={[unsafe, ...posts.slice(1)]} />);

  expect(markup).not.toContain("Destino inseguro");
  expect(markup).not.toContain("javascript:");
  expect(markup.match(/<article\b/g)).toHaveLength(6);
  expect(renderToStaticMarkup(<MegaBlogSection posts={[unsafe]} />)).toBe("");
  expect(renderToStaticMarkup(<MegaBlogSection posts={[{ ...posts[0], articleUrl: "#catalogo" }]} />)).toBe("");
});

test("keeps the image area without a thumbnail, falls back to the Mega Blog category and renders fields as plain text", () => {
  const post = { ...posts[0], title: "<b>Título</b>", category: "", publishedAt: null, imageUrl: "http://media.example/a.webp" };

  const markup = renderToStaticMarkup(<MegaBlogSection posts={[post]} />);

  expect(markup).toContain("aspect-[16/10]");
  expect(markup).not.toContain("<img");
  expect(markup).not.toContain("<time");
  expect(markup).toMatch(/uppercase">Mega Blog<\/span>/);
  expect(markup).toContain("&lt;b&gt;Título&lt;/b&gt;");
  expect(markup).not.toMatch(/<b>/);
  expect(markup).toMatch(/role="status"[^>]*>Artículo 1 de 1<\/span>/);
});

test("keeps the six demo articles on the page with local images and no new tab", () => {
  const markup = renderToStaticMarkup(<MegaBlogSection posts={homeDemoBlogPosts} demo />);

  expect(markup.match(/<article\b/g)).toHaveLength(6);
  expect(markup.match(/<a href="#catalogo" aria-label="[^"]+"/g)).toHaveLength(6);
  expect(markup).toMatch(/<img alt=""[^>]*src="\/demo\/blog-capacitacion\.svg"/);
  expect(markup).not.toMatch(/<article[^>]*><a[^>]*target="_blank"|abre el artículo/);
  expect(markup).toContain('href="https://www.megatravel.pe/es/blog" target="_blank"');
});
