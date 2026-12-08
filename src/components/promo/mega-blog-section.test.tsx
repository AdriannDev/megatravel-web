import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { MegaBlogSection } from "./mega-blog-section";

const thumbnail = "https://media.example/mega-blog/cusco.webp";
const posts = Array.from({ length: 7 }, (_, index) => ({
  guid: String(index),
  title: `Destino ${index}`,
  summary: "Guía de viaje",
  category: "Perú",
  articleUrl: `https://www.megatravel.pe/es/blog/post/${index}`,
  publishedAt: new Date("2026-12-04T00:00:00Z"),
  imageUrl: thumbnail,
}));

test("renders up to six recent articles in the received order with accessible links and R2 thumbnails", () => {
  const markup = renderToStaticMarkup(<MegaBlogSection posts={posts} />);

  expect(markup).toContain(">Mega Blog</h2>");
  expect(markup).toContain(">Ideas que inspiran mejores viajes</p>");
  expect(markup).toContain('aria-label="Artículo anterior"');
  expect(markup).toContain('aria-label="Artículo siguiente"');
  expect([...markup.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map(([, title]) => title))
    .toEqual(posts.slice(0, 6).map(({ title }) => title));
  expect(markup).toContain("Guía de viaje");
  expect(markup).toContain(">Perú</span>");
  expect(markup).toMatch(/<time dateTime="2026-12-04">4 dic\. 2026<\/time>/);
  expect(markup).toMatch(/<img alt="Destino 0"[^>]*data-nimg="fill"/);
  expect(markup).toContain(`/_next/image?url=${encodeURIComponent(thumbnail)}`);
  expect(markup).not.toContain("Sin imagen");
  expect(markup).toContain(`href="${posts[0].articleUrl}" rel="noopener noreferrer" aria-label="Leer artículo: Destino 0"`);
  expect(markup).toContain(">Leer artículo</a>");
  expect(markup).not.toContain('target="_blank"');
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
});

test("shows the thumbnail fallback and renders editorial fields as plain text", () => {
  const post = {
    ...posts[0],
    title: "<b>Título</b>",
    summary: "<i>Resumen</i>",
    category: "<u>Categoría</u>",
    publishedAt: null,
    imageUrl: null,
  };

  const markup = renderToStaticMarkup(<MegaBlogSection posts={[post]} />);

  expect(markup).toContain(">Sin imagen</span>");
  expect(markup).not.toContain("<img");
  expect(markup).not.toContain("<time");
  expect(markup).toContain("&lt;b&gt;Título&lt;/b&gt;");
  expect(markup).toContain("&lt;i&gt;Resumen&lt;/i&gt;");
  expect(markup).toContain("&lt;u&gt;Categoría&lt;/u&gt;");
  expect(markup).not.toMatch(/<[biu]>/);
});
