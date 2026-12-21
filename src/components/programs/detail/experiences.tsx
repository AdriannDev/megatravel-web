"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { container, eyebrow, focusRing, reducedMotionQuery } from ".";
import { useMediaQuery } from "./use-media-query";
import type { GalleryPhoto } from "./gallery";

const PIXELS_PER_SECOND = 35;

export function Experiences({ photos }: { photos: GalleryPhoto[] }) {
  const reducedMotion = useMediaQuery(reducedMotionQuery, true);
  const track = useRef<HTMLDivElement>(null);
  const hovered = useRef(false);
  const touched = useRef(false);
  const groupSize = Math.ceil(photos.length / 8) * 8;

  useEffect(() => {
    const element = track.current;
    if (reducedMotion || !element) return;
    const first = element.children[0] as HTMLElement;
    const next = element.children[groupSize] as HTMLElement;
    let frame: number;
    let previous: number | undefined;
    let fraction = 0;

    const advance = (time: number) => {
      frame = requestAnimationFrame(advance);
      if (document.hidden || hovered.current || touched.current || element.matches(":focus-visible")) {
        previous = undefined;
        return;
      }
      const elapsed = Math.min(time - (previous ?? time), 100);
      previous = time;
      const width = next.offsetLeft - first.offsetLeft;
      if (!width) return;
      const position = (element.scrollLeft + fraction + elapsed * PIXELS_PER_SECOND / 1000) % width;
      element.scrollLeft = position;
      // Keep subpixel motion even when the browser rounds scrollLeft.
      fraction = position - element.scrollLeft;
    };

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      previous = undefined;
      if (entry.isIntersecting) frame = requestAnimationFrame(advance);
    }, { threshold: 0.4 });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [reducedMotion, groupSize]);

  if (!photos.length) return null;
  return (
    <section id="experiencias" aria-labelledby="experiencias-titulo" className={`${container} py-12 max-[761px]:py-8 [@media_screen]:[&+#relacionados]:pt-0 print:hidden`}>
      <div className="mb-6 max-[760px]:mb-5">
        <p className={`${eyebrow} flex items-center gap-2.5 before:h-0.5 before:w-[18px] before:flex-none before:bg-home-accent`}>Experiencias de pasajeros</p>
        <h2 id="experiencias-titulo" className="mt-2 text-[clamp(28px,2.5vw,36px)] font-normal leading-[1.15] tracking-[-1.1px] text-home-ink text-balance">
          Recuerdos que disfrutarán tus pasajeros
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-mt-secondary">Fotos compartidas por agencias y pasajeros en este programa.</p>
      </div>
      <div ref={track} role="region" aria-label="Fotos de pasajeros" tabIndex={0}
        onPointerEnter={(event) => { if (event.pointerType !== "touch") hovered.current = true; }}
        onPointerLeave={() => { hovered.current = false; }}
        onTouchStart={() => { touched.current = true; }}
        onTouchEnd={(event) => { touched.current = event.touches.length > 0; }}
        onTouchCancel={() => { touched.current = false; }}
        className={`grid grid-flow-col auto-cols-[372px_180px_180px_372px_372px_260px] grid-rows-[repeat(2,200px)] gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
          max-[760px]:auto-cols-[172px_152px_142px_172px_168px_152px] max-[760px]:grid-rows-[repeat(2,132px)] max-[760px]:gap-2
          [&>:nth-child(8n+1)]:row-span-2 [&>:nth-child(8n+4)]:row-span-2 [&>:nth-child(8n+7)]:row-span-2 [&>:nth-child(8n+8)]:row-span-2 ${focusRing}`}>
        {Array.from({ length: groupSize * 3 }, (_, index) => {
          const photo = photos[index % groupSize % photos.length];
          const repeated = index >= photos.length;
          return (
            <div key={index} aria-hidden={repeated || undefined} className="relative size-full overflow-clip rounded-home-lg bg-home-outline-hover">
              <Image src={photo.url} alt={repeated ? "" : photo.alt} fill sizes="(max-width: 760px) 172px, 372px" className="object-cover" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
