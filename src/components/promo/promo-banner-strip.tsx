import React from "react";
import type { PublicBanner } from "../../lib/media/banners";
import { ArtworkBanner, HomeHeroBanner, PromoCard } from "./home-hero-banner";
import { PromoCountdown, type PromoBanner } from "./promo-popup";

type StripBanner = PromoBanner & Pick<PublicBanner, "slot" | "countdownEndsAt"> & { countdownEnabled?: boolean };

export function PromoBannerStrip({ banners, timezone = "America/Lima", embedsAllowed }: {
  banners: readonly StripBanner[]; timezone?: string; embedsAllowed?: boolean;
}) {
  const visible = banners.filter((banner) => banner.media).slice(0, 2);
  if (!visible.length) return null;
  if (visible[0].slot === "rompetrafico") return <HomeHeroBanner banners={visible} embedsAllowed={embedsAllowed} controls={false} label="Promoción entre resultados" />;

  const paired = visible.length === 2;
  const sizes = paired ? "(min-width: 1400px) 616px, (min-width: 531px) 50vw, calc(100vw - 36px)"
    : "(min-width: 1400px) 1022px, calc(100vw - 36px)";
  return (
    <div className="mb-7 max-[760px]:mb-6">
      {/* Prototype home.css: the pair stays 1.4fr / 1fr until 530 px, then stacks. */}
      <div className={paired ? "grid gap-4 max-[530px]:gap-2.5 min-[531px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" : undefined}>
      {visible.map((banner, index) => {
        const end = banner.slot === "fin_catalogo_contador" ? banner.countdownEndsAt?.getTime() : undefined;
        const aspect = paired ? (index === 0 ? "aspect-[1.4]" : "aspect-square") : undefined;
        // 013 R7: eyebrow, subtitle, button or countdown go over the artwork; a plain artwork keeps the reference look.
        if (end === undefined && !banner.eyebrow && !banner.subtitle && !banner.buttonLabel && banner.media?.kind === "image") {
          return <ArtworkBanner key={banner.id} banner={{ ...banner, media: banner.media }} sizes={sizes} aspect={aspect} />;
        }
        return (
          <PromoCard key={banner.id} banner={banner} sizes={sizes} embedsAllowed={embedsAllowed} overlay aspect={aspect}>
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
