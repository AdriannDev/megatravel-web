"use client";

import React, { useState, type ReactNode } from "react";
import { PromoArtwork, PromoCarousel, promoHref, PromoVideo, type PromoBanner } from "./promo-popup";

export function PromoCard({ banner, sizes, preload, embedsAllowed, children, overlay, aspect = "aspect-video", onError }: {
  banner: PromoBanner; sizes: string; preload?: boolean; embedsAllowed?: boolean; children?: ReactNode;
  overlay?: boolean; aspect?: string; onError?: () => void;
}) {
  const { media, title, subtitle, linkUrl } = banner;
  if (!media) return null;
  const href = promoHref(linkUrl);
  const label = banner.buttonLabel || (overlay ? "Ver programa" : "Ver promoción");
  const overArtwork = overlay && media.kind === "image";
  return (
    <article className="grid min-w-0 overflow-hidden rounded-[var(--radius-home-lg)] bg-home-surface text-home-ink shadow-[var(--shadow-home-banner)] wrap-anywhere">
      {media.kind === "video" ? <PromoVideo media={media} title={title} embedsAllowed={embedsAllowed} /> : (
        <div className={`relative ${aspect} ${overArtwork ? "col-start-1 row-start-1" : ""}`}>
          <PromoArtwork media={media} mobileMedia={banner.mobileMedia} sizes={sizes} preload={preload} onError={onError} />
        </div>
      )}
      <div className={`grid content-end gap-2 p-4 ${overArtwork ? "z-10 col-start-1 row-start-1 bg-gradient-to-t from-home-backdrop via-home-backdrop/90 to-home-backdrop/40 text-white" : ""}`}>
        {banner.eyebrow && <p className="text-sm font-semibold">{banner.eyebrow}</p>}
        <h2 className="text-xl font-bold">{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {children}
        {href && (
          <a href={href} aria-label={`${label}: ${title}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-self-start rounded-[var(--radius-home-md)] bg-home-blue px-3 font-semibold text-white hover:bg-home-blue-hover focus-visible:outline-2 focus-visible:outline-offset-2">
            {label}
          </a>
        )}
      </div>
    </article>
  );
}

export function HomeHeroBanner({ banners, embedsAllowed, controls = true }: {
  banners: readonly PromoBanner[]; embedsAllowed?: boolean; controls?: boolean;
}) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const visible = banners.filter((banner) => banner.media && !failed.includes(banner.id));
  const slides = visible.map((banner) => (
    <PromoCard key={banner.id} banner={banner} sizes="(min-width: 1280px) 1248px, calc(100vw - 2rem)"
      preload={controls && banner === banners[0] && banner.media?.kind === "image"} embedsAllowed={embedsAllowed}
      onError={() => setFailed((previous) => [...previous, banner.id])} />
  ));
  return <PromoCarousel titles={visible.map(({ title }) => title)} slides={slides} interval={6000} controls={controls} />;
}
