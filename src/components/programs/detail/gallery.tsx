"use client";

/**
 * Gallery — cover photo, counter and thumbnails of the program, with its modal (spec §3.2, brechas D3).
 * GalleryDialog — the photo lightbox, also used by `Experiences`.
 *
 * Gallery props:
 * - `photos` (GalleryPhoto[]): in display order, the cover first (Task 3: `[media.heroImage, ...media.gallery]` without nulls).
 * - `title` (string): program title, shown as the dialog subtitle.
 *
 * GalleryDialog props (mount to open, see DetailDialog):
 * - `photos` (GalleryPhoto[]), `initialIndex?` (default 0), `autoplay?` (start the 2.8 s slideshow), `title`, `subtitle?`, `onClose()`.
 *
 * GalleryPhoto: `{ url, alt, width?, height?, caption? }`; the caption (or else `alt`) is the label in «i / N · label».
 * Thumbnails select inline. Only the lightbox wraps and offers a slideshow.
 * The lightbox moves with its arrows, ← →, and touch swipes of 45 px or more. The slideshow
 * pauses on any manual change and never starts by itself with `prefers-reduced-motion`.
 */
import { ChevronLeft, ChevronRight, Images, ImageOff, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { visualResource } from "../../../lib/content/embed";
import { buttonSubtle, focusRing, iconButton, reducedMotionQuery } from ".";
import { useMediaQuery } from "./use-media-query";
import { DetailDialog } from "./dialog";

export type GalleryPhoto = { url: string; alt: string; width?: number; height?: number; caption?: string };

type GalleryDialogProps = {
  photos: GalleryPhoto[];
  initialIndex?: number;
  autoplay?: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
};

const SLIDE_MS = 2800;
const SWIPE_PX = 45;
const label = (photo: GalleryPhoto) => photo.caption || photo.alt;

export function GalleryDialog({ photos, initialIndex = 0, autoplay = false, title, subtitle, onClose }: GalleryDialogProps) {
  const reducedMotion = useMediaQuery(reducedMotionQuery);
  const [index, setIndex] = useState(initialIndex);
  const [playing, setPlaying] = useState(autoplay && !reducedMotion);
  const touchStart = useRef<number | null>(null);
  const count = photos.length;
  const photo = photos[index] ?? photos[0];

  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), SLIDE_MS);
    return () => clearInterval(timer);
  }, [playing, count]);

  function change(amount: number) {
    setPlaying(false);
    setIndex((current) => (current + amount + count) % count);
  }

  if (!photo) return null;
  return (
    <DetailDialog title={title} subtitle={subtitle} size="gallery" onClose={onClose}
      onKeyDown={(event) => {
        if ((event.target as Element)?.tagName === "VIDEO" || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        change(event.key === "ArrowLeft" ? -1 : 1);
      }}
      footer={<>
        <p aria-live={playing ? "off" : "polite"} className="tabular-nums">{index + 1} / {count} · {label(photo)}</p>
        {count > 1 && (
          <button type="button" className={buttonSubtle} onClick={() => setPlaying(!playing)}>
            {playing ? <Pause aria-hidden="true" size={16} /> : <Play aria-hidden="true" size={16} />}
            {playing ? "Pausar" : "Reproducir fotos"}
          </button>
        )}
      </>}>
      <div className="relative grid min-h-45 touch-pan-y place-items-center select-none"
        onPointerDown={(event) => {
          if (event.pointerType !== "touch" || !event.isPrimary || (event.target as Element).closest?.("button, video")) return;
          touchStart.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={(event) => {
          if (touchStart.current === null) return;
          const distance = event.clientX - touchStart.current;
          touchStart.current = null;
          if (Math.abs(distance) >= SWIPE_PX) change(distance > 0 ? -1 : 1);
        }}
        onPointerCancel={() => { touchStart.current = null; }}>
        <div className="relative h-[min(650px,67dvh)] w-full">
          {visualResource(photo.url)?.mp4 ? (
            <video key={photo.url} src={photo.url} aria-label={label(photo)} controls playsInline preload="metadata" className="size-full" />
          ) : (
            <Image key={photo.url} src={photo.url} alt={photo.alt} fill sizes="(max-width: 1088px) 100vw, 1040px" draggable={false} className="object-contain" />
          )}
        </div>
        {count > 1 && <>
          <button type="button" aria-label="Foto anterior" onClick={() => change(-1)}
            className={`${iconButton} absolute left-3.5 top-1/2 -translate-y-1/2 border-transparent bg-white/95 shadow-detail-play`}>
            <ChevronLeft aria-hidden="true" size={22} />
          </button>
          <button type="button" aria-label="Foto siguiente" onClick={() => change(1)}
            className={`${iconButton} absolute right-3.5 top-1/2 -translate-y-1/2 border-transparent bg-white/95 shadow-detail-play`}>
            <ChevronRight aria-hidden="true" size={22} />
          </button>
        </>}
      </div>
    </DetailDialog>
  );
}

export function Gallery({ photos, title }: { photos: GalleryPhoto[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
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
      <div className="flex aspect-[812/508] flex-col items-center justify-center gap-3 rounded-home-xl bg-home-outline-hover font-semibold text-home-navy">
        <ImageOff aria-hidden="true" size={28} strokeWidth={1.75} />
        Galería en preparación
      </div>
    );
  }

  const video = visualResource(photo.url)?.mp4;
  const move = (amount: number) => setIndex(Math.max(0, Math.min(active + amount, count - 1)));
  const arrow = `${iconButton} absolute top-1/2 -translate-y-1/2 border-transparent bg-white/95 shadow-detail-play aria-disabled:opacity-60`;
  return (
    <>
      <div role="group" aria-label="Galería del programa" className="min-w-0"
        onKeyDown={(event) => {
          if (count < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target === player.current) return;
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}>
        <div className="relative aspect-[812/508] overflow-hidden rounded-home-xl bg-home-navy-dark max-[760px]:-mx-[var(--detail-gutter,20px)] max-[760px]:rounded-none">
          {video ? (
            <video ref={player} key={photo.url} src={photo.url} aria-label={label(photo)} controls playsInline preload="metadata" className="absolute size-full" />
          ) : (
            <Image src={photo.url} alt={photo.alt} fill preload={active === 0} sizes="(max-width: 760px) 100vw, 60vw" className="object-cover" />
          )}
          {count > 1 && <>
            <button type="button" aria-label="Imagen anterior" aria-disabled={active === 0} onClick={() => move(-1)} className={`${arrow} left-3`}>
              <ChevronLeft aria-hidden="true" size={20} />
            </button>
            <button type="button" aria-label="Imagen siguiente" aria-disabled={active === count - 1} onClick={() => move(1)} className={`${arrow} right-3`}>
              <ChevronRight aria-hidden="true" size={20} />
            </button>
          </>}
          <button type="button" aria-label="Ampliar galería" aria-haspopup="dialog"
            onClick={() => { player.current?.pause(); setOpen(true); }}
            className={`absolute right-3 inline-flex min-h-11 items-center gap-1.5 rounded-home-md bg-white/95 px-2.5 text-[13px] font-bold tabular-nums text-home-navy hover:bg-white ${focusRing} ${video ? "top-2.5" : "bottom-2.5"}`}>
            <Images aria-hidden="true" size={16} />Ampliar galería
            {count > 1 && <span aria-hidden="true">{active + 1} / {count}</span>}
          </button>
        </div>
        {count > 1 && <>
          <p aria-live="polite" aria-atomic="true" className="sr-only">{video ? "Video" : "Imagen"} {active + 1} de {count}</p>
          <div ref={rail} role="group" aria-label="Miniaturas del programa"
            className="mt-[19px] grid grid-flow-col auto-cols-[calc((100%-3rem)/5)] gap-3 overflow-x-auto [scrollbar-width:none] print:hidden max-[760px]:-mx-[var(--detail-gutter,20px)] max-[760px]:mt-2 max-[760px]:auto-cols-[72px] max-[760px]:gap-2 max-[760px]:px-[var(--detail-gutter,20px)] max-[760px]:pt-0.5">
            {photos.map((item, position) => (
              <button key={`${item.url}-${position}`} type="button" data-thumb={position} aria-label={`Ver ${label(item)}`}
                aria-pressed={position === active} onClick={() => setIndex(position)}
                className={`relative grid aspect-[153/115] place-items-center overflow-hidden rounded-home-card bg-home-outline-hover text-home-navy max-[760px]:rounded-home-md
                  aria-pressed:after:absolute aria-pressed:after:inset-0 aria-pressed:after:rounded-[inherit] aria-pressed:after:border-[3px] aria-pressed:after:border-home-blue
                  ${focusRing} focus-visible:-outline-offset-4`}>
                {visualResource(item.url)?.mp4 ? (
                  <Play aria-hidden="true" size={20} fill="currentColor" />
                ) : (
                  <Image src={item.url} alt="" fill sizes="(max-width: 760px) 72px, 12vw" className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:hover:scale-105" />
                )}
              </button>
            ))}
          </div>
        </>}
      </div>
      {open && <GalleryDialog photos={photos} initialIndex={active} onClose={() => setOpen(false)} title="Galería del programa" subtitle={title} />}
    </>
  );
}
