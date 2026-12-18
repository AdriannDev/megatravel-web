"use client";

import React, { useState, useSyncExternalStore, type ReactNode } from "react";
import { PromoArtwork, PromoCarousel, promoHref, PromoVideo, type PromoBanner } from "./promo-popup";

export function PromoCard({ banner, sizes, preload, embedsAllowed, children, overlay, aspect = "aspect-video", onError }: {
  banner: PromoBanner; sizes: string; preload?: boolean; embedsAllowed?: boolean; children?: ReactNode;
  overlay?: boolean; aspect?: string; onError?: () => void;
}) {
  const { media, title, alt, subtitle, linkUrl } = banner;
  if (!media) return null;
  const href = promoHref(linkUrl);
  const label = banner.buttonLabel || (overlay ? "Ver programa" : "Ver promoción");
  const overArtwork = overlay && media.kind === "image";
  const caption = overArtwork ? "w-fit rounded-home-sm bg-home-surface px-2 py-1" : "";
  return (
    <article className="grid min-w-0 grid-cols-1 overflow-hidden rounded-[var(--radius-home-lg)] bg-home-surface text-home-ink shadow-[var(--shadow-home-banner)] wrap-anywhere">
      {media.kind === "video" ? <PromoVideo media={media} title={title ?? alt} embedsAllowed={embedsAllowed} /> : (
        <div className={`relative ${aspect} ${overArtwork ? "col-start-1 row-start-1 w-full self-stretch" : ""}`}>
          <PromoArtwork media={media} mobileMedia={banner.mobileMedia} sizes={sizes} preload={preload} onError={onError} />
        </div>
      )}
      <div className={`grid content-end gap-2 p-4 ${overArtwork ? "z-10 col-start-1 row-start-1" : ""}`}>
        {banner.eyebrow && <p className={`text-sm font-semibold ${caption}`}>{banner.eyebrow}</p>}
        {title && <h2 className={`text-xl font-bold ${caption}`}>{title}</h2>}
        {subtitle && <p className={caption}>{subtitle}</p>}
        {children}
        {href && (
          <a href={href} aria-label={`${label}: ${title ?? alt}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-self-start rounded-[var(--radius-home-md)] bg-home-blue px-3 font-semibold text-white hover:bg-home-blue-hover focus-visible:outline-2 focus-visible:outline-offset-2">
            {label}
          </a>
        )}
      </div>
    </article>
  );
}

/** Reference `.grid-end-banner-card` without overlay: the artwork alone, linked when it has a destination. */
export function ArtworkBanner({ banner, sizes, aspect }: { banner: PromoBanner & { media: NonNullable<PromoBanner["media"]> }; sizes: string; aspect?: string }) {
  const title = banner.title ?? banner.alt;
  const href = promoHref(banner.linkUrl);
  const external = href?.startsWith("https:");
  const { width, height } = banner.media;
  // A single artwork keeps its natural ratio; the mobile layout is square, like the reference.
  const natural = !aspect && width && height ? { "--art": `${width} / ${height}` } as React.CSSProperties : undefined;
  const art = <div style={natural} className={`relative ${aspect ?? (natural ? "aspect-(--art)" : "aspect-[1600/640]")} max-[760px]:aspect-square`}>
    <PromoArtwork media={banner.media} mobileMedia={banner.mobileMedia} sizes={sizes} />
  </div>;
  return (
    <article className="relative min-w-0 self-start overflow-hidden rounded-home-lg bg-home-surface shadow-(--shadow-home-grid-banner)">
      <h2 className="sr-only">{title}</h2>
      {href ? <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        aria-label={external ? `${title} (se abre en una pestaña nueva)` : title}
        className="block focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">{art}</a> : art}
    </article>
  );
}

const ratio = (media?: { width?: number | null; height?: number | null } | null) =>
  media?.width && media.height ? `${media.width} / ${media.height}` : undefined;

function HeroSlide({ banner, preload, query, onError }: { banner: PromoBanner; preload?: boolean; query?: string; onError: () => void }) {
  const { media, mobileMedia } = banner;
  const title = banner.title ?? banner.alt;
  if (!media) return null;
  const href = promoHref(banner.linkUrl);
  const external = href?.startsWith("https:");
  const mobileArt = mobileMedia?.kind === "image";
  // Natural ratio of each artwork (reference: 1600x300 hero, square mobile art); the hero is capped at 300 px on desktop.
  const style = { "--art": ratio(media) ?? "16 / 3", "--art-mobile": (mobileArt && ratio(mobileMedia)) || (mobileArt ? "1 / 1" : ratio(media) ?? "16 / 3") } as React.CSSProperties;
  const art = (
    <div style={style} className={`relative aspect-(--art) [@media(max-width:760px)]:aspect-(--art-mobile) ${query ? "min-[761px]:max-h-[300px]" : ""}`}>
      <PromoArtwork media={media} mobileMedia={mobileMedia} query={query} sizes="(min-width: 1400px) 1320px, calc(100vw - 48px)" preload={preload} onError={onError} />
    </div>
  );
  return href ? (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      aria-label={external ? `${title} (se abre en una pestaña nueva)` : title}
      className="block focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">{art}</a>
  ) : art;
}

const mobileQuery = "(max-width: 760px)";

function subscribeToWidth(update: () => void) {
  const viewport = window.matchMedia(mobileQuery);
  viewport.addEventListener("change", update);
  return () => viewport.removeEventListener("change", update);
}

export function HomeHeroBanner({ banners, embedsAllowed, controls = true, label = "Promociones destacadas" }: {
  banners: readonly PromoBanner[]; embedsAllowed?: boolean; controls?: boolean; label?: string;
}) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const phone = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(mobileQuery).matches, () => null);
  const queries = controls ? ["(width > 760px)", mobileQuery] : [undefined];
  return queries.map((query) => {
    const mobile = query === mobileQuery;
    const inactive = controls && phone !== null && mobile !== phone;
    const visible = banners.filter((banner) => banner.media && (!mobile || banner.mobileMedia?.kind === "image")
      && !failed.includes(`${query}:${banner.id}`));
    if (!visible.length) return null;
    const slides = visible.map((banner, index) => {
      const onError = () => setFailed((previous) => [...previous, `${query}:${banner.id}`]);
      if (!mobile && banner.media?.kind === "video") {
        // Native video controls can receive focus even inside a hidden section.
        if (inactive) return null;
        return <PromoCard key={banner.id} banner={banner} sizes="(min-width: 1400px) 1320px, calc(100vw - 48px)" embedsAllowed={embedsAllowed} />;
      }
      return <HeroSlide key={banner.id} banner={mobile ? { ...banner, media: banner.mobileMedia ?? null } : banner}
        preload={controls && index === 0} query={query} onError={onError} />;
    });
    const hidden = !query ? "" : mobile ? "[@media(width>760px)]:hidden" : "[@media(max-width:760px)]:hidden";
    return (
      <section key={query ?? "strip"} inert={inactive} aria-label={label} aria-roledescription="carrusel"
        className={`relative w-full min-w-0 overflow-hidden rounded-[12px] bg-[#eaf2f8] ${hidden}`}>
        <PromoCarousel titles={visible.map(({ title, alt }) => title ?? alt)} slides={slides} interval={inactive ? 0 : 6000} controls={controls} overlay />
      </section>
    );
  });
}
