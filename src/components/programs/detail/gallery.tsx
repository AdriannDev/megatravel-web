"use client";

import { ChevronLeft, ChevronRight, ImageOff, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { visualResource } from "../../../lib/content/embed";
import { focusRing } from ".";

export type GalleryPhoto = { url: string; alt: string; width?: number; height?: number; caption?: string };

const label = (photo: GalleryPhoto) => photo.caption || photo.alt;

export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [index, setIndex] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const count = photos.length;
  const active = Math.min(index, count - 1);
  const photo = photos[active];

  useEffect(() => {
    const strip = rail.current;
    const thumb = strip?.children[active];
    if (!strip || !thumb) return;
    const bounds = strip.getBoundingClientRect();
    const item = thumb.getBoundingClientRect();
    if (item.left < bounds.left) strip.scrollLeft += item.left - bounds.left;
    else if (item.right > bounds.right) strip.scrollLeft += item.right - bounds.right;
  }, [active]);

  if (!photo) {
    return (
      <div className="flex aspect-video flex-col print:hidden items-center justify-center gap-3 rounded-home-xl bg-home-outline-hover font-semibold text-home-navy">
        <ImageOff aria-hidden="true" size={28} strokeWidth={1.75} />
        Galería en preparación
      </div>
    );
  }

  const video = visualResource(photo.url)?.mp4;
  const sizes = "print 100vw, (width < 760px) 100vw, (min-width: 1440px) 812px, 57vw";
  const move = (amount: number) => setIndex(Math.max(0, Math.min(active + amount, count - 1)));
  const arrow = "print:hidden absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:ring-4 focus-visible:ring-black/60 aria-disabled:opacity-60 [&>svg]:drop-shadow-[0_1px_2px_black]";
  return (
    <div role="group" aria-label="Galería del programa" className="min-w-0"
      onKeyDown={(event) => {
        if (count < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target === player.current) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}>
      <div className="relative aspect-video overflow-hidden rounded-home-xl bg-home-navy-dark max-[760px]:-mx-[var(--detail-gutter,20px)] max-[760px]:rounded-none print:mx-0">
        {video ? (
          <video ref={player} key={photo.url} src={photo.url} aria-label={label(photo)} controls playsInline preload="metadata" className="absolute size-full print:hidden" />
        ) : (
          <Image src={photo.url} alt={photo.alt} fill preload={active === 0} sizes={sizes} className={active === 0 ? "object-cover" : "object-cover print:hidden"} />
        )}
        {active !== 0 && (
          <Image src={photos[0].url} alt={photos[0].alt} fill loading="eager" sizes={sizes} className="hidden object-cover print:block" />
        )}
        {count > 1 && <>
          <button type="button" aria-label="Imagen anterior" aria-disabled={active === 0} onClick={() => move(-1)} className={`${arrow} left-3`}>
            <ChevronLeft aria-hidden="true" size={26} strokeWidth={2.25} />
          </button>
          <button type="button" aria-label="Imagen siguiente" aria-disabled={active === count - 1} onClick={() => move(1)} className={`${arrow} right-3`}>
            <ChevronRight aria-hidden="true" size={26} strokeWidth={2.25} />
          </button>
        </>}
      </div>
      {count > 1 && <>
        <p aria-live="polite" aria-atomic="true" className="sr-only">{video ? "Video" : "Imagen"} {active + 1} de {count}</p>
        <div ref={rail} role="group" aria-label="Miniaturas del programa"
          className="mt-[19px] grid grid-flow-col auto-cols-[calc((100%-3rem)/5)] gap-3 overflow-x-auto [scrollbar-width:none] print:hidden max-[760px]:-mx-[var(--detail-gutter,20px)] max-[760px]:mt-2 max-[760px]:auto-cols-[72px] max-[760px]:gap-2 max-[760px]:px-[var(--detail-gutter,20px)] max-[760px]:pt-0.5">
          {photos.map((item, position) => (
            <button key={`${item.url}-${position}`} type="button" data-thumb={position} aria-label={`Ver ${label(item)}`}
              aria-pressed={position === active} onClick={() => setIndex(position)}
              className={`relative grid aspect-video place-items-center overflow-hidden rounded-home-card bg-home-outline-hover text-home-navy max-[760px]:rounded-home-md
                aria-pressed:after:absolute aria-pressed:after:inset-0 aria-pressed:after:rounded-[inherit] aria-pressed:after:border-[3px] aria-pressed:after:border-home-blue
                ${focusRing} focus-visible:-outline-offset-4`}>
              {visualResource(item.url)?.mp4 ? (
                <Play aria-hidden="true" size={20} fill="currentColor" />
              ) : (
                <Image src={item.url} alt="" fill sizes="(width < 760px) 72px, (min-width: 1440px) 153px, 11vw" className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:hover:scale-105" />
              )}
            </button>
          ))}
        </div>
      </>}
    </div>
  );
}
