"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { formatShortDate, safeHttpsUrl } from "../../lib/content/format";
import type { getMegaBlogPosts } from "../../lib/media/blog";

type MegaBlogPost = Awaited<ReturnType<typeof getMegaBlogPosts>>[number];
const arrow = "size-11 rounded-full border border-home-border-strong text-xl text-home-navy focus-visible:outline-2";

export function MegaBlogSection({ posts }: { posts: readonly MegaBlogPost[] }) {
  const track = useRef<HTMLDivElement>(null);
  const trackId = useId();
  const [{ first, last }, setRange] = useState({ first: 0, last: 0 });
  const articles = posts.flatMap((post) => {
    const href = safeHttpsUrl(post.articleUrl);
    return href ? [{ ...post, href }] : [];
  }).slice(0, 6);
  function updateRange() {
    const slider = track.current;
    if (!slider) return;
    const { left, right } = slider.getBoundingClientRect();
    const visible = Array.from(slider.children).flatMap((card, index) => {
      const bounds = card.getBoundingClientRect();
      return bounds.left >= left - 1 && bounds.right <= right + 1 ? [index + 1] : [];
    });
    if (visible.length) setRange({ first: visible[0], last: visible[visible.length - 1] });
  }
  useEffect(() => {
    if (!track.current) return;
    const observer = new ResizeObserver(updateRange);
    observer.observe(track.current);
    return () => observer.disconnect();
  }, [articles.length]);

  function move(direction: number) {
    const slider = track.current;
    const [firstCard, secondCard] = Array.from(slider?.children ?? []);
    if (slider && secondCard) {
      slider.scrollBy({ left: direction * (secondCard.getBoundingClientRect().left - firstCard.getBoundingClientRect().left) });
    }
  }

  if (articles.length === 0) return null;

  return (
    <section aria-label="Mega Blog" className="min-w-0 space-y-4 text-home-ink">
      <h2 className="text-sm font-bold text-home-navy uppercase">Mega Blog</h2>
      <p className="text-2xl font-bold">Ideas que inspiran mejores viajes</p>
      <p className="text-home-ink-body">Conoce las novedades, destinos y oportunidades que Mega Travel tiene para tus pasajeros.</p>
      <a className="inline-flex min-h-11 items-center text-home-blue underline focus-visible:outline-2" href="https://www.megatravel.pe/es/blog">Ver todos los artículos</a>
      <div id={trackId} ref={track} role="group" aria-label="Artículos" tabIndex={0} onScroll={updateRange}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}
        className="grid auto-cols-[100%] grid-flow-col gap-4 overflow-x-auto snap-x snap-mandatory motion-safe:scroll-smooth min-[641px]:auto-cols-[calc((100%-1rem)/2)] min-[901px]:auto-cols-[calc((100%-2rem)/3)]">
        {articles.map(({ guid, href, title, summary, category, imageUrl, publishedAt }) => {
          const thumbnail = safeHttpsUrl(imageUrl);
          const date = publishedAt?.toISOString().slice(0, 10);

          return (
            <article key={guid} className="grid min-w-0 snap-start grid-rows-[auto_1fr] overflow-hidden rounded-[var(--radius-home-xl)] border border-home-border bg-home-surface wrap-anywhere">
              <div className="relative aspect-[16/10] bg-home-bg">
                {thumbnail ? (
                  <Image src={thumbnail} alt={title} fill
                    sizes="(min-width: 901px) 33vw, (min-width: 641px) 50vw, 100vw" className="object-cover" />
                ) : (
                  <span className="absolute inset-0 grid place-items-center bg-home-blue text-white">Sin imagen</span>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-2 p-4">
                {(category || date) && <p className="flex flex-wrap gap-x-2 text-sm text-home-muted">
                  {category && <span>{category}</span>}
                  {date && <time dateTime={date}>{formatShortDate(date)}</time>}
                </p>}
                <h3 className="text-xl font-semibold">{title}</h3>
                {summary && <p>{summary}</p>}
                <a href={href} rel="noopener noreferrer" aria-label={`Leer artículo: ${title}`}
                  className="mt-auto inline-flex min-h-11 min-w-11 items-center self-start text-home-blue underline focus-visible:outline-2 focus-visible:outline-offset-2">
                  Leer artículo
                </a>
              </div>
            </article>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-2">
        {articles.length > 1 && <>
          <button type="button" aria-controls={trackId} aria-label="Artículo anterior" className={arrow} onClick={() => move(-1)}>‹</button>
          <button type="button" aria-controls={trackId} aria-label="Artículo siguiente" className={arrow} onClick={() => move(1)}>›</button>
        </>}
        {last > 0 && <p role="status" className="text-sm text-home-muted">Artículos {first}–{last} de {articles.length}</p>}
      </div>
    </section>
  );
}
