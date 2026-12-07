import React from "react";
import { PromoCard } from "./home-hero-banner";
import { PromoCountdown, type PromoBanner } from "./promo-popup";

type StripBanner = PromoBanner & { slot: string; countdownEndsAt: Date | null };

export function PromoBannerStrip({ banners, timezone = "America/Lima", embedsAllowed }: {
  banners: readonly StripBanner[]; timezone?: string; embedsAllowed?: boolean;
}) {
  const visible = banners.slice(0, 2);
  if (!visible.length) return null;

  const paired = visible.length === 2;
  const sizes = paired ? "(min-width: 1280px) 616px, (min-width: 768px) 50vw, calc(100vw - 2rem)"
    : "(min-width: 1280px) 1248px, calc(100vw - 2rem)";
  return (
    <div className={paired ? "grid gap-4 md:grid-cols-2" : undefined}>
      {visible.map((banner) => {
        const end = banner.slot === "inicio_grilla" ? banner.countdownEndsAt?.getTime() : undefined;
        return (
          <PromoCard key={banner.id} banner={banner} sizes={sizes} embedsAllowed={embedsAllowed}>
            {end !== undefined && (
              <PromoCountdown key={end} end={end}>
                <time className="sr-only" dateTime={new Date(end).toISOString()}>
                  Termina el {new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: timezone }).format(end)}
                  {" a las "}{new Intl.DateTimeFormat("es-PE", { timeStyle: "short", timeZone: timezone }).format(end)} ({timezone})
                </time>
              </PromoCountdown>
            )}
          </PromoCard>
        );
      })}
    </div>
  );
}
