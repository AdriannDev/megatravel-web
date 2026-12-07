import Image from "next/image";
import React, { type ReactNode } from "react";
import { safeHttpsUrl } from "../../lib/content/format";
import { PromoCarousel, PromoVideo, type PromoBanner } from "./promo-popup";

export function PromoCard({ banner, sizes, preload, embedsAllowed, children }: {
  banner: PromoBanner; sizes: string; preload?: boolean; embedsAllowed?: boolean; children?: ReactNode;
}) {
  const { media, title, subtitle, linkUrl } = banner;
  const href = linkUrl && /^\/(?![/\\])[^\s\\]*$/.test(linkUrl) ? linkUrl : safeHttpsUrl(linkUrl);
  return (
    <article className="min-w-0 rounded-lg border border-web-border bg-web-surface font-sans text-base text-web-ink wrap-anywhere">
      {media.kind === "video" ? <PromoVideo media={media} title={title} embedsAllowed={embedsAllowed} /> : (
        <div className="relative aspect-video overflow-hidden rounded-t-lg bg-web-surface">
          <Image src={media.url} alt={media.alt} fill sizes={sizes} preload={preload} className="object-cover" />
        </div>
      )}
      <div className="grid gap-2 p-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {children}
        {href && (
          <a href={href} aria-label={`Ver promoción: ${title}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-self-start rounded-lg px-2 text-web-brand underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus">
            Ver promoción
          </a>
        )}
      </div>
    </article>
  );
}

export function HomeHeroBanner({ banners, embedsAllowed }: { banners: readonly PromoBanner[]; embedsAllowed?: boolean }) {
  const slides = banners.map((banner, index) => (
    <PromoCard key={banner.id} banner={banner} sizes="(min-width: 1280px) 1248px, calc(100vw - 2rem)"
      preload={index === 0 && banner.media.kind === "image"} embedsAllowed={embedsAllowed} />
  ));
  if (slides.length < 2) return slides[0] ?? null;
  return <PromoCarousel titles={banners.map(({ title }) => title)} slides={slides} />;
}
