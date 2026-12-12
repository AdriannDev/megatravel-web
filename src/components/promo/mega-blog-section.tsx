"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { safeHttpsUrl } from "../../lib/content/format";
import { homeCopy } from "../../lib/content/home-copy";
import type { getMegaBlogPosts } from "../../lib/media/blog";
import { CatalogIcon } from "../programs/catalog-icons";

type MegaBlogPost = Awaited<ReturnType<typeof getMegaBlogPosts>>[number];

const { blog } = homeCopy;
const monthFormat = new Intl.DateTimeFormat("es-PE", { month: "short", timeZone: "UTC" });
// Reference label «27 nov, 2026».
const dateLabel = (date: Date) => `${date.getUTCDate()} ${monthFormat.format(date).replace(".", "").toLowerCase()}, ${date.getUTCFullYear()}`;
const link = "inline-flex items-center gap-[7px] text-[13px] whitespace-nowrap text-home-navy";
const arrow = "grid size-11 cursor-pointer place-items-center rounded-full border border-home-blog-border bg-home-surface text-home-navy enabled:hover:border-home-accent enabled:hover:text-home-accent focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-home-navy disabled:cursor-default disabled:opacity-35";

/** Mega Blog carousel of the reference home (3/2/1 cards). `demo` (HOME_DEMO_CATALOG) keeps links and images local. */
export function MegaBlogSection({ posts, demo = false }: { posts: readonly MegaBlogPost[]; demo?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ first: 0, last: 0, start: true, end: true });
  const articles = posts.flatMap((post) => {
    const href = demo ? post.articleUrl : safeHttpsUrl(post.articleUrl);
    return href ? [{ ...post, href, image: demo ? post.imageUrl : safeHttpsUrl(post.imageUrl) }] : [];
  }).slice(0, 6);
  const newTab = { target: "_blank", rel: "noopener noreferrer" };

  useEffect(() => {
    const slider = track.current;
    if (!slider) return;
    const update = () => {
      const cards = Array.from(slider.children) as HTMLElement[];
      const firstLeft = cards[0]?.offsetLeft ?? 0;
      const visible = cards.flatMap((card, index) => {
        const left = card.offsetLeft - firstLeft - slider.scrollLeft;
        return left < slider.clientWidth - 2 && left + card.offsetWidth > 2 ? [index] : [];
      });
      setRange({
        first: (visible[0] ?? 0) + 1, last: (visible.at(-1) ?? 0) + 1, start: slider.scrollLeft <= 2,
        end: slider.scrollLeft >= slider.scrollWidth - slider.clientWidth - 2,
      });
    };
    const observer = new ResizeObserver(update);
    observer.observe(slider);
    slider.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); slider.removeEventListener("scroll", update); };
  }, [articles.length]);

  function navigate(direction: -1 | 1) {
    const slider = track.current;
    const first = slider?.firstElementChild as HTMLElement | null;
    if (!slider || !first) return;
    const gap = Number.parseFloat(getComputedStyle(slider).columnGap) || 0;
    const step = first.offsetWidth + gap;
    const count = Math.max(1, Math.round((slider.clientWidth + gap) / step));
    const index = Math.round(slider.scrollLeft / step) + direction * count;
    slider.scrollTo({ left: Math.max(0, index * step), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  if (articles.length === 0) return null;

  return (
    <section aria-labelledby="megablog-title" aria-roledescription="carrusel" className="min-w-0 pt-[42px] pb-[46px] text-home-ink-body max-[641px]:pt-[34px] max-[641px]:pb-[38px]">
      <div className="mb-[22px] flex items-end justify-between gap-6 max-[641px]:mb-[18px] max-[641px]:block">
        <div>
          <p className="flex items-center gap-2 text-[9px] font-[750] tracking-[1.7px] text-home-eyebrow min-[1500px]:text-[10px]">{blog.eyebrow}</p>
          <h2 id="megablog-title" className="my-2 text-[clamp(24px,3vw,34px)] leading-[1.08] font-normal tracking-[-0.035em]">{blog.title}</h2>
          <p className="max-w-[620px] text-[14px] leading-[1.55] text-home-blog-muted">{blog.description}</p>
        </div>
        <a href={blog.href} {...newTab} className={`${link} rounded-lg font-[750] underline-offset-3 hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-home-navy max-[641px]:mt-4`}>
          {blog.allArticles} <CatalogIcon name="external" size={16} />
          <span className="sr-only">{blog.newTab}</span>
        </a>
      </div>
      <div className="mb-3 flex items-center justify-between gap-4">
        <span role="status" aria-live="polite" aria-atomic="true" className="text-[12px] text-home-blog-muted">
          {blog.status(range.first || 1, range.last || Math.min(3, articles.length), articles.length)}
        </span>
        <div className="flex gap-2">
          <button type="button" aria-label={blog.previous} aria-controls="megablog-track" disabled={range.start} onClick={() => navigate(-1)} className={arrow}>
            <CatalogIcon name="chevronLeft" size={20} />
          </button>
          <button type="button" aria-label={blog.next} aria-controls="megablog-track" disabled={range.end} onClick={() => navigate(1)} className={arrow}>
            <CatalogIcon name="chevronRight" size={20} />
          </button>
        </div>
      </div>
      <div id="megablog-track" ref={track} tabIndex={0} role="group" aria-label={blog.track}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          navigate(event.key === "ArrowLeft" ? -1 : 1);
        }}
        className="relative grid auto-cols-[calc((100%-40px)/3)] grid-flow-col gap-5 overflow-x-auto overscroll-x-contain pt-1 pb-3.5 [scrollbar-color:var(--color-home-blog-scrollbar)_transparent] [scrollbar-width:thin] snap-x snap-mandatory focus-visible:rounded-lg focus-visible:outline-3 focus-visible:outline-offset-[5px] focus-visible:outline-home-navy max-[901px]:auto-cols-[calc((100%-20px)/2)] max-[641px]:auto-cols-[100%]">
        {articles.map(({ guid, href, title, category, image, publishedAt }, index) => (
          <article key={guid} role="group" aria-roledescription="diapositiva" aria-label={`${index + 1} de ${articles.length}`}
            className="min-w-0 snap-start overflow-hidden rounded-[var(--radius-home-xl)] border border-home-blog-border bg-home-surface shadow-home-blog-card transition-[translate,box-shadow] duration-180 has-[>a:hover]:-translate-y-[3px] has-[>a:hover]:shadow-home-blog-card-hover motion-reduce:transition-none">
            <a href={href} {...(demo ? {} : newTab)} aria-label={blog.readAria(title, !demo)}
              className="group block h-full focus-visible:rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-home-navy">
              <div className="relative aspect-[16/10] overflow-hidden bg-home-blog-image">
                {image && <Image src={image} alt="" fill sizes="(min-width: 901px) 33vw, (min-width: 641px) 50vw, 100vw"
                  className="object-cover transition-transform duration-280 group-hover:scale-[1.035] motion-reduce:transition-none" />}
              </div>
              <div className="flex min-h-[192px] flex-col items-start p-[18px] max-[641px]:min-h-[170px]">
                <div className="mb-[13px] flex w-full items-center justify-between gap-2.5 text-[11px] text-home-blog-muted">
                  <span className="min-w-0 tracking-[0.055em] wrap-anywhere text-home-navy uppercase">{category || blog.fallbackCategory}</span>
                  {publishedAt && <time dateTime={publishedAt.toISOString().slice(0, 10)} className="inline-flex shrink-0 items-center gap-[5px] whitespace-nowrap">
                    <CatalogIcon name="calendar" size={14} />{dateLabel(publishedAt)}
                  </time>}
                </div>
                <h3 className="line-clamp-3 text-[20px] leading-[1.3] font-[750] tracking-[-0.025em]">{title}</h3>
                <span className={`${link} mt-auto pt-[18px] font-medium underline-offset-3 group-hover:underline`}>
                  {blog.read} <CatalogIcon name="external" size={15} />
                </span>
              </div>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
