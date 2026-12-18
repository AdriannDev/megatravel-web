"use client";

/**
 * Carousel — the common horizontal carousel of the program page (UX5, prototype `Carousel.tsx`).
 * Used for optional tours, related programs and itinerary photos. Slides can be Server Component output.
 *
 * Props:
 * - `label` (string): accessible name of the scrollable track (e.g. «Tours opcionales»).
 * - `arrowsLabel` (string): arrow names, «{arrowsLabel} anteriores» / «{arrowsLabel} siguientes».
 * - `dotsLabel` (string): page dot names, «{dotsLabel} N».
 * - `heading?`: section heading, laid out to the left of the arrows ("cards" variant).
 * - `hint?`: short text shown left of the dots on wide screens (e.g. «Desliza para descubrir más programas»).
 * - `variant?`: "cards" (4 / 3 / 76 % per view, default) | "single" (one photo per view, arrows over it, live «i / N»).
 * - `children`: one child per slide.
 *
 * Arrows are disabled at the edges, dots carry `aria-current` and are 44 × 44 px, the track is focusable and snaps,
 * and scrolling is instant with `prefers-reduced-motion`. Without JavaScript the track still scrolls natively.
 */
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { focusRing, galleryArrow, iconButton, iconButtonShape, scrollBehavior } from ".";

type CarouselProps = {
  label: string;
  arrowsLabel: string;
  dotsLabel: string;
  heading?: ReactNode;
  hint?: ReactNode;
  variant?: "cards" | "single";
  children: ReactNode;
};

const tracks = {
  cards: "auto-cols-[calc((100%-72px)/4)] gap-6 max-[960px]:auto-cols-[calc((100%-48px)/3)] max-[760px]:auto-cols-[minmax(238px,76%)] max-[760px]:gap-3",
  single: "auto-cols-[100%] rounded-home-lg",
};

export function Carousel({ label, arrowsLabel, dotsLabel, heading, hint, variant = "cards", children }: CarouselProps) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ page: 0, pages: variant === "single" ? slides.length : 1 });
  const { page, pages } = position;

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    function sync() {
      if (!element?.clientWidth) return;
      const range = element.scrollWidth - element.clientWidth;
      const pages = 1 + Math.ceil(Math.max(0, range - 1) / element.clientWidth);
      const page = range > 0 ? Math.round(element.scrollLeft * (pages - 1) / range) : 0;
      setPosition((current) => current.page === page && current.pages === pages ? current : { page, pages });
    }
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(element);
    element.addEventListener("scroll", sync, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", sync);
    };
  }, [slides.length]);

  function go(target: number) {
    const element = track.current;
    if (!element || pages < 2) return;
    const progress = Math.max(0, Math.min(target, pages - 1)) / (pages - 1);
    element.scrollTo({ left: progress * (element.scrollWidth - element.clientWidth), behavior: scrollBehavior() });
  }

  const overlay = variant === "single";
  const chevron = overlay ? { size: 26, strokeWidth: 2.25 } : { size: 20 };
  const nextArrow = `${iconButtonShape} border-home-blue bg-home-blue text-white hover:enabled:bg-home-blue-hover`;
  const arrows = (
    <>
      <button type="button" aria-label={`${arrowsLabel} anteriores`} disabled={page === 0} onClick={() => go(page - 1)}
        className={overlay ? `${galleryArrow} left-3 disabled:opacity-60` : `print:hidden ${iconButton}`}>
        <ChevronLeft aria-hidden="true" {...chevron} />
      </button>
      <button type="button" aria-label={`${arrowsLabel} siguientes`} disabled={page >= pages - 1} onClick={() => go(page + 1)}
        className={overlay ? `${galleryArrow} right-3 disabled:opacity-60` : `print:hidden ${nextArrow}`}>
        <ChevronRight aria-hidden="true" {...chevron} />
      </button>
    </>
  );

  return (
    <div className="min-w-0">
      {!overlay && (
        <div className={heading ? "mb-8 flex items-end justify-between gap-4 max-[760px]:mb-5 print:break-after-avoid" : "mb-4 flex justify-end print:hidden"}>
          {heading && <div className="min-w-0">{heading}</div>}
          <div className="flex flex-none gap-2 max-[760px]:gap-1">{arrows}</div>
        </div>
      )}
      <div className="relative">
        <div ref={track} role="region" aria-label={label} tabIndex={0}
          className={`grid snap-x snap-mandatory grid-flow-col overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${focusRing}
            ${tracks[variant]} ${overlay ? "" : "max-[760px]:-mx-[var(--detail-gutter,20px)] max-[760px]:px-[var(--detail-gutter,20px)] max-[760px]:scroll-px-[var(--detail-gutter,20px)]"}
            print:mx-0 print:grid-flow-row print:grid-cols-2 print:overflow-visible print:px-0`}>
          {slides.map((slide, index) => <div key={index} className="min-w-0 snap-start print:break-inside-avoid">{slide}</div>)}
        </div>
        {overlay && arrows}
      </div>
      <div className={`flex items-center justify-center gap-4 ${overlay ? "" : "mt-4"} print:hidden`}>
        {hint && <span className="mr-auto text-sm text-home-catalog-muted max-[760px]:hidden">{hint}</span>}
        {overlay && <span aria-live="polite" className="sr-only">{page + 1} / {pages}</span>}
        {pages > 1 && (
          <div className={`flex items-center ${overlay ? "justify-center -space-x-8" : ""}`} aria-label={dotsLabel} role="group">
            {Array.from({ length: pages }, (_, index) => (
              <button key={index} type="button" aria-label={`${dotsLabel} ${index + 1}`} aria-current={index === page ? "true" : undefined}
                onClick={() => go(index)}
                className={`group grid min-h-11 min-w-11 place-items-center rounded-full ${focusRing}
                  ${overlay ? "relative before:absolute before:inset-y-0 before:z-10 before:w-3" : ""}`}>
                <span aria-hidden="true" className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none
                  ${index === page ? `${overlay ? "w-1.5" : "w-7"} bg-home-blue` : "w-1.5 bg-home-outline-border group-hover:bg-home-outline-hover-border"}`} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
