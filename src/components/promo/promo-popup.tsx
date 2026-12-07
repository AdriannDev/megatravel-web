"use client";

import Image from "next/image";
import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { visualResource } from "../../lib/content/embed";
import { safeHttpsUrl } from "../../lib/content/format";
import { VisualResource } from "../programs/visual-resource";

export type PromoBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  linkUrl: string | null;
  media: { kind: "image" | "video"; url: string; alt: string };
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";
const button = `min-h-11 min-w-11 rounded-lg bg-web-brand px-4 py-2 font-semibold text-web-on-brand ${focus}`;

export function PromoVideo({ media, title, embedsAllowed }: {
  media: PromoBanner["media"]; title: string; embedsAllowed?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const https = safeHttpsUrl(media.url);
  const resource = https && visualResource(https);
  if (resource && resource.mode === "Video" && !resource.mp4) {
    return <VisualResource embedUrl={https} embedsAllowed={embedsAllowed} />;
  }
  const src = /^\/(?![/\\])[^\s\\]*$/.test(media.url) ? media.url : https;
  return !src || src === failedSource ? (
    <p className="grid aspect-video place-items-center bg-web-surface p-4 text-center">No se pudo reproducir el video</p>
  ) : (
    <video src={src} aria-label={media.alt || title} width={1200} height={675} controls preload="none"
      onError={() => setFailedSource(src)} className={`aspect-video w-full rounded-t-lg bg-web-ink ${focus}`} />
  );
}

export function PromoCarousel({ slides, titles }: { slides: ReactNode[]; titles: string[] }) {
  const [index, setIndex] = useState(0);
  const current = index % slides.length;
  function move(by: number) {
    setIndex((previous) => (previous + by + slides.length) % slides.length);
  }

  return (
    <div className="grid gap-2 font-sans">
      {slides[current]}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => move(-1)}>Anterior</button>
        <button type="button" className={button} onClick={() => move(1)}>Siguiente</button>
      </div>
      <p className="sr-only" role="status">{`Promoción ${current + 1} de ${slides.length}: ${titles[current]}`}</p>
    </div>
  );
}

export function PromoCountdown({ end, children }: { end: number; children?: ReactNode }) {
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

  if (remaining === 0) return <p>Cuenta regresiva finalizada</p>;
  const seconds = remaining ?? 0;
  const units = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return (
    <p className="min-h-6">
      {children}
      {remaining !== null && (
        <span aria-hidden="true" className="flex flex-wrap gap-x-1">
          Termina en {units.map((value, index) => {
            const unit = ["d", "h", "min", "s"][index];
            return <span key={unit}>{index === 0 ? value : String(value).padStart(2, "0")} {unit}</span>;
          })}
        </span>
      )}
    </p>
  );
}

type PopupBanner = PromoBanner & { updatedAt: Date };

export function PromoPopup({ banners, embedsAllowed }: { banners: readonly PopupBanner[]; embedsAllowed?: boolean }) {
  const banner = banners[0];
  if (!banner) return null;
  const storageKey = `promo-popup:${banner.id}:${banner.updatedAt.toISOString()}`;
  return <PopupDialog key={storageKey} banner={banner} storageKey={storageKey} embedsAllowed={embedsAllowed} />;
}

function PopupDialog({ banner, storageKey, embedsAllowed }: {
  banner: PopupBanner; storageKey: string; embedsAllowed?: boolean;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const { title, subtitle, linkUrl, media } = banner;
  const href = linkUrl && /^\/(?![/\\])[^\s\\]*$/.test(linkUrl) ? linkUrl : safeHttpsUrl(linkUrl);

  useEffect(() => {
    const modal = dialog.current;
    if (dismissed || !modal) return;
    try { if (window.sessionStorage.getItem(storageKey)) return; } catch { /* Storage may be disabled. */ }
    const previous = document.activeElement;
    modal.showModal();
    close.current?.focus();
    return () => {
      modal.close();
      if (previous instanceof HTMLElement && previous !== document.body && previous.isConnected) {
        previous.focus({ preventScroll: true });
      } else {
        const heading = document.querySelector<HTMLElement>("main h1, h1");
        if (heading) {
          if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
    };
  }, [storageKey, dismissed]);

  function dismiss() {
    try { window.sessionStorage.setItem(storageKey, "1"); } catch { /* Storage may be disabled. */ }
    setDismissed(true);
  }

  if (dismissed) return null;
  return (
    <dialog ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-lg border border-web-border bg-web-surface font-sans text-base text-web-ink wrap-anywhere backdrop:bg-web-ink/70"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button, a[href], iframe, video[controls]");
        const first = controls[0];
        const last = controls[controls.length - 1];
        const current = document.activeElement;
        if (event.shiftKey ? current === first : current === last) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }}>
      <div className="sticky top-0 z-10 flex justify-end bg-web-surface p-4">
        <button ref={close} type="button" className={button} onClick={dismiss}>Cerrar promoción</button>
      </div>
      {media.kind === "video" ? <PromoVideo media={media} title={title} embedsAllowed={embedsAllowed} /> : (
        <div className="relative aspect-video bg-web-surface">
          <Image src={media.url} alt={media.alt} fill sizes="(min-width: 800px) 768px, calc(100vw - 2rem)" className="object-cover" />
        </div>
      )}
      <div className="grid gap-2 p-4">
        <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {href && <a href={href} aria-label={`Ver promoción: ${title}`}
          className={`inline-flex min-h-11 min-w-11 items-center justify-self-start rounded-lg px-2 text-web-brand underline ${focus}`}>
          Ver promoción
        </a>}
      </div>
    </dialog>
  );
}
