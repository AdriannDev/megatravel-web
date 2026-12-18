"use client";

import Image, { getImageProps } from "next/image";
import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { safeHttpsUrl } from "../../lib/content/format";
import type { PublicBanner, PublicPopupSlide } from "../../lib/media/banners";
import { PromoPlayer, promoPlayer } from "./promo-player";

type Media = Pick<NonNullable<PublicBanner["media"]>, "kind" | "url" | "alt"> & { width?: number | null; height?: number | null };
export type PromoBanner = Pick<PublicBanner, "id" | "title" | "alt" | "subtitle" | "linkUrl"> &
  Partial<Pick<PublicBanner, "eyebrow" | "buttonLabel">> & { media: Media | null; mobileMedia?: Media | null };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-blue";
const button = `min-h-11 min-w-11 rounded-[var(--radius-home-md)] bg-home-blue px-3 font-semibold text-white hover:bg-home-blue-hover ${focus}`;
export function promoHref(url: string | null) {
  return url && /^\/(?![/\\])[^\s\\]*$/.test(url) ? url : safeHttpsUrl(url);
}

export function PromoVideo({ media, title, embedsAllowed }: {
  media: Media; title: string; embedsAllowed?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const https = safeHttpsUrl(media.url);
  const resource = https && promoPlayer(https);
  if (resource) return <PromoPlayer source={https} {...resource} embedsAllowed={embedsAllowed} />;
  const src = promoHref(media.url);
  return !src || src === failedSource ? (
    <p className="grid aspect-video place-items-center bg-home-surface p-4 text-center">No se pudo reproducir el video</p>
  ) : (
    <video src={src} aria-label={media.alt || title} width={1200} height={675} controls preload="none"
      onError={() => setFailedSource(src)} className={`aspect-video w-full bg-home-ink ${focus}`} />
  );
}

export function PromoArtwork({ media, mobileMedia, sizes, preload, query, onError }: {
  media: Media; mobileMedia?: Media | null; sizes: string; preload?: boolean; query?: string; onError?: () => void;
}) {
  const mobileQuery = "(max-width: 760px)";
  const desktop = { src: media.url, alt: media.alt, sizes, fill: true, className: "object-cover" };
  if (query) {
    const art = getImageProps(desktop).props;
    return <>
      {preload && <link rel="preload" as="image" media={query} imageSrcSet={art.srcSet} imageSizes={art.sizes} />}
      <picture>
        <source media={query} srcSet={art.srcSet} sizes={art.sizes} />
        <Image fill alt={media.alt} className={desktop.className} onError={onError} loading={preload ? "eager" : "lazy"}
          src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" />
      </picture>
    </>;
  }
  if (mobileMedia?.kind !== "image") return <Image {...desktop} alt={media.alt} preload={preload} onError={onError} />;
  const mobile = getImageProps({ ...desktop, src: mobileMedia.url }).props;
  return <>
    {preload && ([[mobile, mobileQuery], [getImageProps(desktop).props, "(width > 760px)"]] as const).map(([art, query]) => (
      <link key={query} rel="preload" as="image" media={query} imageSrcSet={art.srcSet} imageSizes={art.sizes} />
    ))}
    <picture>
      <source media={mobileQuery} srcSet={mobile.srcSet} sizes={mobile.sizes} />
      <Image {...desktop} alt={media.alt} loading={preload ? "eager" : "lazy"} onError={onError} />
    </picture>
  </>;
}

const overlayButton = "pointer-events-auto absolute grid size-8 place-items-center rounded-full bg-[#051d2e38] p-1.5 text-white backdrop-blur-[2px] hover:bg-[#051d2e80] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
function OverlayIcon({ d, size = 21 }: { d: string; size?: number }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

export function PromoCarousel({ slides, titles, interval, controls = true, overlay = false }: {
  slides: ReactNode[]; titles: string[]; interval: number; controls?: boolean; overlay?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const carousel = useRef<HTMLDivElement>(null);
  const current = index % slides.length;
  useEffect(() => {
    if (!interval || paused || slides.length < 2) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval>;
    function syncRotation(event?: MediaQueryListEvent) {
      clearInterval(timer);
      if (!overlay && event?.matches) setIndex(0);
      if (!motion.matches) timer = setInterval(() => {
        if (!carousel.current?.matches(":hover, :focus-within")) setIndex((previous) => (previous + 1) % slides.length);
      }, interval);
    }
    syncRotation();
    motion.addEventListener("change", syncRotation);
    return () => { clearInterval(timer); motion.removeEventListener("change", syncRotation); };
  }, [interval, overlay, paused, slides.length]);

  function move(by: number) {
    setIndex((previous) => (previous + by + slides.length) % slides.length);
  }

  if (slides.length < 2) return slides[0] ?? null;
  const status = <p className="sr-only" aria-live={paused ? "polite" : "off"}>{`Promoción ${current + 1} de ${slides.length}: ${titles[current]}`}</p>;
  if (overlay) return (
    <div ref={carousel} className="group relative">
      {slides[current]}
      {controls && <div className="pointer-events-none absolute inset-0 opacity-[0.22] transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-[0.48]">
        <button type="button" aria-label="Banner anterior" className={`${overlayButton} left-2 top-1/2 -translate-y-1/2 min-[761px]:left-3`} onClick={() => move(-1)}>
          <OverlayIcon d="m15 18-6-6 6-6" />
        </button>
        <button type="button" aria-label="Banner siguiente" className={`${overlayButton} right-2 top-1/2 -translate-y-1/2 min-[761px]:right-3`} onClick={() => move(1)}>
          <OverlayIcon d="m9 18 6-6-6-6" />
        </button>
        <button type="button" aria-label={paused ? "Reanudar carrusel" : "Pausar carrusel"} aria-pressed={paused}
          className={`${overlayButton} bottom-2 right-2`} onClick={() => setPaused(!paused)}>
          {paused ? <OverlayIcon d="M6 3l14 9-14 9z" size={17} /> : <OverlayIcon d="M14 4h4v16h-4zM6 4h4v16H6z" size={17} />}
        </button>
      </div>}
      {status}
    </div>
  );
  return <div ref={carousel}>{slides[current]}</div>;
}

export function PromoCountdown({ end, compact = false }: { end: number; compact?: boolean }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    let timer = setTimeout(tick, 0);
    function tick() {
      const ms = Math.max(0, end - Date.now());
      setRemaining(Math.ceil(ms / 1000));
      if (ms) timer = setTimeout(tick, ms % 1000 || 1000);
    }
    return () => clearTimeout(timer);
  }, [end]);

  if (!remaining) return null;
  const units = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
  const labels = compact ? ["DÍAS", "HRS", "MINS", "SEGS"] : ["Días", "Horas", "Minutos", "Segundos"];
  return (
    <div>
      {!compact && <p>Esta promoción termina en</p>}
      <dl className="flex flex-wrap gap-1">
        {units.map((value, index) => <div key={labels[index]} className={`rounded-[var(--radius-home-sm)] py-1 text-center text-xs text-home-navy ${compact ? "bg-home-surface px-1" : "bg-home-blue-soft px-2"}`}>
          <dt>{labels[index]}</dt><dd className="font-bold tabular-nums">{String(value).padStart(2, "0")}</dd>
        </div>)}
      </dl>
    </div>
  );
}

type PopupBanner = PromoBanner & Pick<PublicBanner, "updatedAt"> & Partial<Pick<PublicBanner,
  "popupFormat" | "popupKind" | "popupDelaySeconds" | "popupFrequency" | "countdownEnabled" | "countdownEndsAt" | "slides">>;

export function PromoPopup({ banners, embedsAllowed }: { banners: readonly PopupBanner[]; embedsAllowed?: boolean }) {
  const banner = banners[0];
  if (!banner) return null;
  if (banner.popupFormat === "solo_imagen" && banner.media?.kind !== "image") return null;
  if (banner.popupFormat === "carrusel" && (banner.slides?.length !== 3 || banner.slides.some(({ media }) => media.kind !== "image"))) return null;
  const storageKey = `promo-popup:${banner.id}:${banner.updatedAt.toISOString()}`;
  return <PopupDialog key={storageKey} banner={banner} storageKey={storageKey} embedsAllowed={embedsAllowed} />;
}

function PopupCopy({ eyebrow, title, message, linkUrl, buttonLabel, children }: Omit<PublicPopupSlide, "position" | "media"> & { children?: ReactNode }) {
  const href = promoHref(linkUrl);
  return <div className="grid content-center gap-3 p-5">
    {eyebrow && <p className="font-semibold text-home-navy">{eyebrow}</p>}
    {title && <h2 className="text-2xl font-bold">{title}</h2>}
    {message && <p>{message}</p>}
    {children}
    {href && <a href={href} className={`inline-flex items-center justify-self-start ${button}`}>{buttonLabel || "Conocer más"}</a>}
  </div>;
}

function PopupDialog({ banner, storageKey, embedsAllowed }: {
  banner: PopupBanner; storageKey: string; embedsAllowed?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"pending" | "open" | "dismissed">("pending");
  const dismissed = state === "dismissed";
  const { title, alt, subtitle, linkUrl, media, popupFormat, popupKind, popupFrequency, popupDelaySeconds, slides = [] } = banner;
  const name = title ?? alt;
  const imageOnly = popupFormat === "solo_imagen";
  const carousel = popupFormat === "carrusel";
  const daily = popupFrequency === "diaria";

  useEffect(() => {
    const modal = dialog.current;
    if (dismissed || !modal) return;
    let ready = false;
    let previous: Element | null = null;
    function openWhenAvailable() {
      if (!modal || !ready || modal.open || document.visibilityState !== "visible" || document.querySelector("dialog[open]")) return;
      const now = Date.now();
      try {
        const seen = (daily ? window.localStorage : window.sessionStorage).getItem(storageKey);
        if (seen && (!daily || now - Number(seen) < 86_400_000)) return;
      } catch { /* Storage may be disabled. */ }
      previous = document.activeElement;
      modal.showModal();
      setState("open");
      modal.focus();
      try { (daily ? window.localStorage : window.sessionStorage).setItem(storageKey, String(now)); } catch { /* Storage may be disabled. */ }
    }
    const timer = setTimeout(() => { ready = true; openWhenAvailable(); }, (popupDelaySeconds ?? 0) * 1000);
    document.addEventListener("visibilitychange", openWhenAvailable);
    document.addEventListener("close", openWhenAvailable, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", openWhenAvailable);
      document.removeEventListener("close", openWhenAvailable, true);
      if (!modal.open) return;
      modal.close();
      const search = document.querySelector<HTMLElement>("input#main-search, #main-search input[type=search], main input[name=q]");
      if (search) search.focus({ preventScroll: true });
      else if (previous instanceof HTMLElement && previous !== document.body && previous.isConnected) {
        previous.focus({ preventScroll: true });
      } else {
        const heading = document.querySelector<HTMLElement>("main h1, h1");
        if (heading) {
          if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
    };
  }, [daily, storageKey, dismissed, popupDelaySeconds]);

  if (dismissed) return null;
  const dismiss = () => setState("dismissed");
  const sizes = "(min-width: 712px) 680px, calc(100vw - 2rem)";
  const cover = imageOnly || carousel;
  const imageFocus = "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white";
  const firstImage = carousel ? slides[0]?.media : media;
  const ratio = firstImage?.width && firstImage.height ? firstImage.width / firstImage.height : 16 / 9;
  const artwork = media?.kind === "video" ? <PromoVideo media={media} title={name} embedsAllowed={embedsAllowed} /> : media && (
    <div className="relative aspect-video" style={{ aspectRatio: imageOnly ? ratio : undefined }}>
      <PromoArtwork media={media} mobileMedia={banner.mobileMedia} sizes={sizes} />
    </div>
  );
  const href = imageOnly ? promoHref(linkUrl) : null;
  return (
    <dialog ref={dialog} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-[var(--radius-home-xl)] text-home-ink outline-none shadow-[var(--shadow-home-modal)] wrap-anywhere backdrop:bg-home-backdrop/67 backdrop:backdrop-blur-xs
        ${cover ? "overflow-hidden bg-transparent" : `overflow-y-auto bg-home-surface ${media ? "max-w-[920px]" : "max-w-[520px]"}`}`}
      style={cover ? { maxWidth: `min(680px, (100dvh - 2rem) * ${ratio})` } : undefined}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button, a[href], iframe, video[controls]");
        const first = controls[0];
        const last = controls[controls.length - 1];
        const current = document.activeElement;
        if (current === event.currentTarget || current === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }}>
      <div className={cover ? "contents" : "sticky top-0 z-10 h-[60px] bg-home-surface"}>
        <button type="button" aria-label="Cerrar" title="Cerrar promoción" onClick={dismiss}
          className={`absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-full
            ${cover ? "text-white drop-shadow-[0_1px_2px_black]" : "text-home-ink"}
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:ring-4 focus-visible:ring-black/60`}>
          <OverlayIcon d="M6 6l12 12M18 6 6 18" size={26} />
        </button>
      </div>
      {carousel ? <PromoCarousel interval={state === "open" ? 2000 : 0} titles={slides.map((slide) => slide.media.alt)} slides={slides.map((slide) => {
        const url = promoHref(slide.linkUrl);
        const image = <PromoArtwork media={slide.media} sizes={sizes} />;
        return <div key={slide.position} className="relative" style={{ aspectRatio: ratio }}>
          {url ? <a href={url} aria-label={slide.buttonLabel || slide.media.alt || name} className={`absolute inset-0 ${imageFocus}`}>{image}</a> : image}
        </div>;
      })} /> : imageOnly ? (href ? <a href={href} aria-label={banner.buttonLabel || name} className={`block ${imageFocus}`}>{artwork}</a> : artwork) : (
        <div className={media ? "grid items-center min-[641px]:grid-cols-2" : undefined}>
          {artwork}
          <PopupCopy title={title} message={subtitle} linkUrl={linkUrl} buttonLabel={banner.buttonLabel ?? null}
            eyebrow={banner.eyebrow || (popupKind === "noticia" ? "Noticias Megatravel" : "Especial para tu agencia")}>
            {popupKind !== "noticia" && banner.countdownEnabled && banner.countdownEndsAt && <PromoCountdown end={banner.countdownEndsAt.getTime()} />}
          </PopupCopy>
        </div>
      )}
    </dialog>
  );
}
