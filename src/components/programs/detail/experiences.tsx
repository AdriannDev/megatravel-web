"use client";

/**
 * Experiences — «Experiencias de pasajeros» section (spec §3.12, brechas D18, prototype `ProgramSections.tsx` GuestExperiences).
 * Renders the whole `<section id="experiencias">` (heading, Pausar/Reanudar and the photo track); nothing without photos.
 * Task 3 places it after the optional tours and adds «Experiencias» (`experiencias`) to ProgramNav when photos exist.
 *
 * Props:
 * - `photos` (GalleryPhoto[]): `passengerPhotos` of PublishedProgramDetail (url, alt, caption).
 * - `title` (string): program title, shown as the gallery dialog subtitle.
 *
 * The track scrolls by itself while at least 40 % visible and stops under a hovering pointer, while it contains focus,
 * while the tab is hidden, after «Pausar», and from the start with `prefers-reduced-motion`. A photo opens GalleryDialog.
 */
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { buttonSubtle, container, eyebrow, focusRing, photoTag, reducedMotionQuery } from ".";
import { useMediaQuery } from "./use-media-query";
import { GalleryDialog, type GalleryPhoto } from "./gallery";

const STEP_MS = 50;
const label = (photo: GalleryPhoto) => photo.caption || photo.alt;

export function Experiences({ photos, title }: { photos: GalleryPhoto[]; title: string }) {
  const reducedMotion = useMediaQuery(reducedMotionQuery, true);
  const [pausedChoice, setPaused] = useState<boolean>();
  const [opened, setOpened] = useState<number | null>(null);
  const paused = pausedChoice ?? reducedMotion;
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = track.current;
    if (paused || !element) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (!entry.isIntersecting) return;
      timer = setInterval(() => {
        if (document.hidden || element.contains(document.activeElement)) return;
        if (matchMedia("(hover: hover) and (pointer: fine)").matches && element.matches(":hover")) return;
        const last = element.scrollWidth - element.clientWidth;
        if (last > 0) element.scrollLeft = element.scrollLeft >= last - 1 ? 0 : element.scrollLeft + 1;
      }, STEP_MS);
    }, { threshold: 0.4 });
    observer.observe(element);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [paused, photos.length]);

  if (!photos.length) return null;
  return (
    <section id="experiencias" aria-labelledby="experiencias-titulo" className="py-20 max-[760px]:py-12 print:hidden">
      <div className={`${container} mb-8 flex items-end justify-between gap-4 max-[760px]:mb-5`}>
        <div className="min-w-0">
          <p className={`${eyebrow} flex items-center gap-2.5 before:h-0.5 before:w-[18px] before:flex-none before:bg-home-accent`}>Experiencias de pasajeros</p>
          <h2 id="experiencias-titulo" className="mt-2 text-[clamp(28px,2.5vw,36px)] font-normal leading-[1.15] tracking-[-1.1px] text-home-ink text-balance">
            Así viajan los pasajeros de tus colegas
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-mt-secondary">Fotos compartidas por agencias y pasajeros en este programa.</p>
        </div>
        <button type="button" className={`${buttonSubtle} flex-none`} onClick={() => setPaused(!paused)}>
          {paused ? <Play aria-hidden="true" size={14} /> : <Pause aria-hidden="true" size={14} />}
          {paused ? "Reanudar" : "Pausar"}
        </button>
      </div>
      <div ref={track} role="region" aria-label="Fotos de pasajeros" tabIndex={0}
        className={`grid grid-flow-col auto-cols-[372px_180px_180px_372px_372px_260px] grid-rows-[repeat(2,200px)] gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain px-[var(--detail-gutter,clamp(24px,4.167vw,60px))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
          max-[760px]:auto-cols-[172px_152px_142px_172px_168px_152px] max-[760px]:grid-rows-[repeat(2,132px)] max-[760px]:gap-2
          [&>:nth-child(8n+1)]:row-span-2 [&>:nth-child(8n+4)]:row-span-2 [&>:nth-child(8n+7)]:row-span-2 [&>:nth-child(8n+8)]:row-span-2 ${focusRing}`}>
        {photos.map((photo, index) => (
          <button key={`${photo.url}-${index}`} type="button" aria-label={`Ampliar foto de ${label(photo)}`} onClick={() => setOpened(index)}
            className="group relative block size-full overflow-clip rounded-home-lg bg-home-outline-hover focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-home-navy">
            <Image src={photo.url} alt="" fill sizes="(max-width: 760px) 172px, 372px"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />
            <span className={`${photoTag} absolute bottom-2.5 left-2.5 max-w-[calc(100%-20px)] text-left max-[760px]:bottom-1.5 max-[760px]:left-1.5 max-[760px]:text-[9px]`}>
              Foto de pasajero · {label(photo)}
            </span>
          </button>
        ))}
      </div>
      {opened !== null && (
        <GalleryDialog photos={photos} initialIndex={opened} title="Experiencias de pasajeros" subtitle={title} onClose={() => setOpened(null)} />
      )}
    </section>
  );
}
