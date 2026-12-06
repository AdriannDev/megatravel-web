import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractMegaBlogPosts, parseSpanishShortDate } from "./blog-html";

const BASE = "https://www.megatravel.pe/es/blog";
const fixture = readFileSync("docs/specs/005-medios-promocion/fixtures/mega-blog.html", "utf8");
const page = (cards: string) =>
  `<?xml version="1.0"?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "x.dtd"><html><body>` +
  `<div id="blogResults" class="dev-blog-results"><div class="mt-20"><h2>Sección</h2><div class="o-layout">${cards}</div></div></div></body></html>`;
const card = ({ href = "/es/blog/post/10/a", src = "https://cdn.example/a.png", title = "Título", summary = "Resumen",
  date = "04 dic, 2026", label = "" } = {}) =>
  `<div class="o-layout__item"><div><a href="${href}" class="dev-post"><img data-src="${src}" src="/no-photo.jpg" class="lazy-img" />` +
  `<h3>${title}</h3><p>${summary}</p></a><div><b>${date}</b>${label ? `<a class="c-tag dev-post-label">${label}</a>` : ""}</div></div></div>`;

describe("extractMegaBlogPosts on the real fixture", () => {
  const posts = extractMegaBlogPosts(fixture, BASE);

  it("returns the 6 newest unique posts, date then ID descending", () => {
    expect(posts.map((p) => p.guid)).toEqual(["2118", "2109", "2094", "2037", "2034", "2019"].map((id) => `/es/blog/post/${id}`));
    expect(posts.map((p) => p.publishedOn)).toEqual(["2026-12-04", "2026-12-04", "2026-12-03", "2026-11-27", "2026-11-27", "2026-11-24"]);
  });

  it("keeps summary, category, data-src and the canonical article URL", () => {
    expect(posts[2]).toEqual({
      guid: "/es/blog/post/2094",
      title: "Este 2027 ofrece Una semana en el Caribe de Punta Cana con All inclusive",
      summary: "Conoce el nuevo programa al Caribe con salidas aéreas de Arajet",
      category: "NUEVO PRODUCTO",
      articleUrl: "https://www.megatravel.pe/es/blog/post/2094/este-2027-ofrece-una-semana-en-el-caribe-de-punta-cana-con-all-inclusive",
      imageUrl: "https://tr2storage.blob.core.windows.net/headerimages/rgaQDrzuem0qE5OxpY-rntO6031VkSbY8d.jpeg",
      publishedOn: "2026-12-03",
    });
    expect(posts[5].title).toContain("Santo Domingo & Punta Cana");
    expect(posts.every((p) => p.summary && p.category && p.imageUrl?.startsWith("https://tr2storage."))).toBe(true);
  });

  it("falls back to the section h2 when a card has no label, and parses 'sept'", () => {
    const all = extractMegaBlogPosts(fixture.replace(/<b>(0[34]|2[47]|18) (dic|nov), 2026<\/b>/g, "<b>01 ene, 2020</b>"), BASE);
    const noLabel = all.find((p) => p.guid === "/es/blog/post/376");
    expect(noLabel).toMatchObject({ category: "TIPS DE VENTAS MEGA TRAVEL PERU", publishedOn: "2025-10-20" });
    expect(all.find((p) => p.guid === "/es/blog/post/297")).toMatchObject({ category: "TIPS DE VENTAS", publishedOn: "2025-09-23" });
  });

  it("ignores the footer list outside #blogResults", () => {
    const footerOnly = fixture.slice(fixture.indexOf('<div class="u-border--top'));
    expect(extractMegaBlogPosts(footerOnly, BASE)).toEqual([]);
  });
});

describe("extractMegaBlogPosts on synthetic HTML", () => {
  it("returns [] for empty, missing or redesigned markup", () => {
    expect(extractMegaBlogPosts("", BASE)).toEqual([]);
    expect(extractMegaBlogPosts("<html><body><p>Mantenimiento</p></body></html>", BASE)).toEqual([]);
    expect(extractMegaBlogPosts(page('<article><a href="/blog/10">Nuevo diseño</a></article>'), BASE)).toEqual([]);
    expect(extractMegaBlogPosts(page(card({ date: "hace 2 días" })), BASE)).toEqual([]);
    expect(extractMegaBlogPosts(page(card({ title: "" })), BASE)).toEqual([]);
  });

  it("requires the §6 selectors: a redesign with generic post links returns [] (R6)", () => {
    const generic = [
      '<a href="/es/blog/post/11/a"><h3>Título</h3><b>04 dic, 2026</b></a>',
      '<a href="/es/blog/post/12/b"><h3>Título</h3><span>04 dic, 2026</span></a>',
      '<a href="/es/blog/post/13/c"><img src="https://cdn.example/a.png"><h3>Título</h3><span>04 dic, 2026</span></a>',
      '<a href="/es/blog/post/14/d" class="post-card"><img data-src="https://cdn.example/a.png" class="lazy-img">' +
        "<h3>Título</h3><p>Resumen</p><b>04 dic, 2026</b></a>",
      '<div><a href="/es/blog/post/15/e"><h3>Título</h3></a><div><b>04 dic, 2026</b></div></div>',
    ];
    for (const html of generic) expect(extractMegaBlogPosts(page(html), BASE), html).toEqual([]);
    const redesign = fixture.replaceAll("dev-post", "post-item").replaceAll("lazy-img", "img-lazy");
    expect(extractMegaBlogPosts(redesign, BASE)).toEqual([]);
  });

  it("requires #blogResults.dev-blog-results and cards inside a div.mt-20 section with its h2 (R6)", () => {
    expect(extractMegaBlogPosts(fixture.replace('id="blogResults" class="dev-blog-results"', 'id="blogResults"'), BASE)).toEqual([]);
    expect(extractMegaBlogPosts(fixture.replaceAll('class="mt-20', 'class="mt-x'), BASE)).toEqual([]);
    expect(extractMegaBlogPosts(`<div id="blogResults" class="dev-blog-results"><h2>Sección</h2>${card()}</div>`, BASE)).toEqual([]);
    expect.soft(extractMegaBlogPosts(page(card()).replace('dev-blog-results">', 'dev-blog-results" /><div>'), BASE), "root").toEqual([]);
    expect.soft(extractMegaBlogPosts(page(card()).replace('mt-20">', 'mt-20" /><div>'), BASE), "mt-20").toEqual([]);
  });

  it("reads 'Publicaciones más recientes' links with img.lazy-img[data-src], h3 and a span date", () => {
    const recent = '<a href="/es/blog/post/20/r"><img data-src="https://cdn.example/r.png" class="lazy-img">' +
      "<span>NOVEDADES</span><h3>Reciente</h3><span>05 dic, 2026</span></a>";
    expect(extractMegaBlogPosts(page(recent), BASE)).toEqual([{ guid: "/es/blog/post/20", title: "Reciente", summary: "",
      category: "NOVEDADES", articleUrl: "https://www.megatravel.pe/es/blog/post/20/r", imageUrl: "https://cdn.example/r.png",
      publishedOn: "2026-12-05" }]);
  });

  it("decodes entities before plain(): no '<' survives in title, summary or category (XSS)", () => {
    const [post] = extractMegaBlogPosts(page(card({
      title: "&lt;script&gt;alert(1)&lt;/script&gt;Viaje &amp; sol &#x3C;img src=x onerror=alert(1)&#62;",
      summary: "<img src=x onerror=alert(1)>Texto <b>fuerte</b> &quot;ok&quot; &#39;si&#39; &amp;lt;b&amp;gt;",
      label: "<script>alert(1)</script>Ofertas &nbsp;&#128512;",
    })), BASE);
    expect(post.title).toBe("alert(1)Viaje & sol");
    expect(post.summary).toBe(`Texto fuerte "ok" 'si' &lt;b&gt;`);
    expect(post.category).toBe("alert(1)Ofertas 😀");
    expect([post.title, post.summary, post.category].join("")).not.toContain("<");
  });

  it("drops article links off www.megatravel.pe and unsafe thumbnails (SSRF)", () => {
    const cards = [
      card({ href: "/es/blog/post/1/ok", src: "http://cdn.example/a.png" }),
      card({ href: "/es/blog/post/2/ok", src: "https://127.0.0.1/a.png" }),
      card({ href: "/es/blog/post/3/ok", src: "https://169.254.169.254/latest/meta-data" }),
      card({ href: "/es/blog/post/4/ok", src: "javascript:alert(1)" }),
      card({ href: "/es/blog/post/5/ok", src: "https://[::1]/a.png" }),
      card({ href: "//evil.example/es/blog/post/6/x" }),
      card({ href: "https://evil.example/es/blog/post/7/x" }),
      card({ href: "/es/blog/post/8/x\"><script>" }),
    ].join("");
    const posts = extractMegaBlogPosts(page(cards), BASE);
    expect(posts.map((p) => p.guid)).toEqual(["/es/blog/post/5", "/es/blog/post/4", "/es/blog/post/3", "/es/blog/post/2", "/es/blog/post/1"]);
    expect(posts.every((p) => p.imageUrl === null)).toBe(true);
    expect(posts.every((p) => p.articleUrl.startsWith("https://www.megatravel.pe/es/blog/post/"))).toBe(true);
    expect(JSON.stringify(posts)).not.toContain("<");
    expect(extractMegaBlogPosts(page(card()), "https://evil.example/es/blog")).toEqual([]);
  });

  it("deduplicates by post ID and caps at 6", () => {
    const cards = Array.from({ length: 9 }, (_, i) => card({ href: `/es/blog/post/${i + 1}/x`, date: `0${i + 1} nov, 2026` })).join("");
    const posts = extractMegaBlogPosts(page(cards + card({ href: "/es/blog/post/9/y", summary: "Otro" })), BASE);
    expect(posts.map((p) => p.guid)).toEqual([9, 8, 7, 6, 5, 4].map((id) => `/es/blog/post/${id}`));
    expect(posts[0].summary).toBe("Resumen");
  });

  it("stays linear on hostile input", () => {
    const hostile = `<div id="blogResults">${"<a href='/es/blog/post/1/".repeat(20_000)}<a ${"x=y ".repeat(100_000)}>${"<".repeat(100_000)}&#${"9".repeat(50_000)}`;
    const started = performance.now();
    expect(extractMegaBlogPosts(hostile, BASE)).toEqual([]);
    expect(performance.now() - started).toBeLessThan(1_000);
  });
});

describe("parseSpanishShortDate", () => {
  it("parses short Spanish months with or without dot", () => {
    expect(parseSpanishShortDate("04 dic, 2026")).toBe("2026-12-04");
    expect(parseSpanishShortDate(" 23  sept, 2025 ")).toBe("2025-09-23");
    expect(parseSpanishShortDate("1 sep. 2025")).toBe("2025-09-01");
    expect(parseSpanishShortDate("15 Ene, 2027")).toBe("2027-01-15");
  });

  it("rejects invalid dates and formats", () => {
    for (const text of ["31 feb, 2026", "00 dic, 2026", "04 dec, 2026", "2026-12-04", "dic 04, 2026", ""]) {
      expect(parseSpanishShortDate(text), text).toBeNull();
    }
  });
});
