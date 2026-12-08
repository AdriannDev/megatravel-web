import React from "react";
import { HomeHeroBanner, PromoCard } from "./home-hero-banner";
import { PromoCountdown, type PromoBanner } from "./promo-popup";

type StripBanner = PromoBanner & { slot: string; countdownEndsAt: Date | null; countdownEnabled?: boolean };

export function PromoBannerStrip({ banners, timezone = "America/Lima", embedsAllowed }: {
  banners: readonly StripBanner[]; timezone?: string; embedsAllowed?: boolean;
}) {
  const visible = banners.filter((banner) => banner.media).slice(0, 2);
  if (!visible.length) return null;
  if (visible[0].slot === "rompetrafico") return <HomeHeroBanner banners={visible} embedsAllowed={embedsAllowed} controls={false} label="Promoción entre resultados" />;

  const paired = visible.length === 2;
  const sizes = paired ? "(min-width: 1280px) 616px, (min-width: 768px) 50vw, calc(100vw - 2rem)"
    : "(min-width: 1280px) 1248px, calc(100vw - 2rem)";
  return (
    <div className="@container">
      <div className={paired ? "grid gap-4 @min-[861px]:grid-cols-[minmax(0,900fr)_minmax(0,640fr)]" : undefined}>
      {visible.map((banner, index) => {
        const end = banner.slot === "inicio_grilla" ? banner.countdownEndsAt?.getTime() : undefined;
        return (
          <PromoCard key={banner.id} banner={banner} sizes={sizes} embedsAllowed={embedsAllowed} overlay
            aspect={paired ? (index === 0 ? "aspect-[900/640]" : "aspect-square") : undefined}>
            {end !== undefined && (
              <>
                <time className="sr-only" dateTime={new Date(end).toISOString()}>
                  Vigente hasta el {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: timezone }).format(end)}
                  {" a las "}{new Intl.DateTimeFormat("es-PE", { timeStyle: "short", timeZone: timezone }).format(end)} ({timezone})
                </time>
                {banner.countdownEnabled !== false && <PromoCountdown key={end} end={end} compact />}
              </>
            )}
          </PromoCard>
        );
      })}
      </div>
    </div>
  );
}
