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
 * Up to 6 thumbnails: the 3rd plays the slideshow, the 6th shows «+N fotos» when there are more. Without photos it shows
 * «Galería en preparación». The lightbox moves with its arrows, ← →, and touch swipes of 45 px or more; the slideshow
 * pauses on any manual change and never starts by itself with `prefers-reduced-motion`.
 */
import { ChevronLeft, ChevronRight, Images, ImageOff, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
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
          if (event.pointerType !== "touch" || !event.isPrimary || (event.target as Element).closest?.("button")) return;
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
          <Image key={photo.url} src={photo.url} alt={photo.alt} fill sizes="(max-width: 1088px) 100vw, 1040px" draggable={false} className="object-contain" />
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
  const [open, setOpen] = useState<{ index: number; autoplay: boolean } | null>(null);
  const cover = photos[0];

  if (!cover) {
    return (
      <div className="flex aspect-[812/508] flex-col items-center justify-center gap-3 rounded-home-xl bg-home-outline-hover font-semibold text-home-navy">
        <ImageOff aria-hidden="true" size={28} strokeWidth={1.75} />
        Galería en preparación
      </div>
    );
  }

  const show = (index: number, autoplay = false) => setOpen({ index, autoplay });
  const extra = photos.length - 5;
  return (
    <div className="min-w-0">
      <div className="relative overflow-hidden rounded-home-xl bg-home-navy-dark max-[760px]:-mx-[var(--detail-gutter,20px)] max-[760px]:rounded-none">
        <button type="button" aria-label="Ampliar la foto del programa" onClick={() => show(0)}
          className="relative block aspect-[812/508] w-full focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">
          <Image src={cover.url} alt={cover.alt} fill preload sizes="(max-width: 760px) 100vw, 60vw" className="object-cover" />
        </button>
        {photos.length > 1 && (
          <button type="button" aria-label="Reproducir fotos del programa" onClick={() => show(Math.min(2, photos.length - 1), true)}
            className={`absolute left-1/2 top-1/2 hidden size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-home-navy shadow-detail-play max-[760px]:grid ${focusRing}`}>
            <Play aria-hidden="true" size={24} className="translate-x-0.5" fill="currentColor" />
          </button>
        )}
        <button type="button" aria-label={`Abrir galería de ${photos.length} fotos`} onClick={() => show(0)}
          className={`absolute bottom-2.5 right-3 hidden min-h-11 items-center gap-1.5 rounded-home-md bg-white/95 px-2.5 text-[13px] font-bold tabular-nums text-home-navy max-[760px]:inline-flex ${focusRing}`}>
          <Images aria-hidden="true" size={16} />1 / {photos.length}
        </button>
      </div>
      <div role="group" aria-label="Fotos del programa"
        className="mt-[19px] grid grid-cols-5 gap-3 print:hidden max-[760px]:-mx-[var(--detail-gutter,20px)] max-[760px]:mt-2 max-[760px]:grid-flow-col max-[760px]:auto-cols-[72px] max-[760px]:grid-cols-none max-[760px]:gap-2 max-[760px]:overflow-x-auto max-[760px]:px-[var(--detail-gutter,20px)] max-[760px]:pt-0.5 max-[760px]:[scrollbar-width:none] max-[760px]:snap-x">
        {photos.slice(0, 6).map((photo, index) => {
          const more = index === 5 && photos.length > 6;
          const name = index === 2 ? "Reproducir fotos del programa" : more ? "Ver todas las fotos de la galería" : `Ampliar ${photo.alt}`;
          return (
            <button key={`${photo.url}-${index}`} type="button" data-thumb={index} aria-label={name} onClick={() => show(index, index === 2)}
              className={`relative aspect-[153/115] snap-start overflow-hidden rounded-home-card bg-home-outline-hover focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-home-navy max-[760px]:rounded-home-md
                ${index === 0 ? "hidden max-[760px]:block" : ""}`}>
              <Image src={photo.url} alt="" fill sizes="(max-width: 760px) 72px, 12vw" className="object-cover transition-transform duration-500 ease-out hover:scale-105 motion-reduce:transition-none" />
              {index === 2 && (
                <span aria-hidden="true" className="absolute bottom-2 left-2 grid size-6.5 place-items-center rounded-full bg-white/90 text-home-navy">
                  <Play size={12} fill="currentColor" className="translate-x-px" />
                </span>
              )}
              {more && <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-home-ink/60 text-[15px] font-bold text-white">+{extra} fotos</span>}
            </button>
          );
        })}
      </div>
      {open && (
        <GalleryDialog photos={photos} initialIndex={open.index} autoplay={open.autoplay} onClose={() => setOpen(null)}
          title={open.autoplay ? "Vista previa del viaje" : "Galería del programa"} subtitle={title} />
      )}
    </div>
  );
}
