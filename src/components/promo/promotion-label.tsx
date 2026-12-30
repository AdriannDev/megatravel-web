import { Heart, Sparkles } from "lucide-react";
import { useId } from "react";
import type { PublicPromotion } from "../../lib/content/export";

const background = "absolute inset-0 size-full";
const wave = "M0 22 C0 27.8 3 29.2 8 29.8 C24 31.8 43 31.4 65 28.9 C86 26.5 102 26.8 117 28.8 C126 29.8 132 31 136 29 C138.7 27.6 140 25.4 140 22";

export function PromotionLabel({ design, cardStyle, children }: {
  design: PublicPromotion["design"];
  cardStyle?: PublicPromotion["style"];
  children: string;
}) {
  const gradient = useId();
  const flash = cardStyle === "flash_sale";
  const base = "relative inline-flex min-w-0 max-w-full items-center self-center text-left font-[750] wrap-anywhere";
  switch (design) {
    case "fiestas_patrias":
      return <span className={`${base} px-[0.6rem] py-2.5 text-[13px] leading-[1.2] text-promo-flag-ink`}>
        <svg className="absolute inset-x-0 top-0 h-3.5 w-full" viewBox="0 0 112 14" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradient}>
              <stop offset="0" stopColor="var(--color-promo-red)" />
              <stop offset="20%" stopColor="var(--color-promo-flag-light)" />
              <stop offset="50%" stopColor="var(--color-promo-flag-center)" />
              <stop offset="78%" stopColor="var(--color-promo-flag-fold)" />
              <stop offset="100%" stopColor="var(--color-promo-flag-end)" />
            </linearGradient>
          </defs>
          <path d="M0 6 C18 -2 36 2 56 5 C76 8 94 -3 112 5 V14 H0 Z" fill={`url(#${gradient})`} />
          <path d="M0 12 C18 6 36 9 56 11 C76 13 94 5 112 11 V14 H0 Z" fill="white" />
        </svg>
        <span className="absolute inset-x-0 inset-y-[13px] bg-white" aria-hidden="true" />
        <svg className="absolute inset-x-0 bottom-0 h-3.5 w-full" viewBox="0 22 112 14" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 22 H112 V34 C94 26 76 37 56 34 C36 31 18 27 0 35 Z" fill={`url(#${gradient})`} />
          <path d="M0 22 H112 V27 C94 21 76 29 56 27 C36 25 18 22 0 28 Z" fill="white" />
        </svg>
        <span className="relative">{children}</span>
      </span>;
    case "semana_santa":
      return <span className={`${base} min-h-[25px] px-3 py-[3px] text-xs leading-[1.2] text-promo-easter-ink`}>
        <svg className={background} viewBox="0 0 106 25" preserveAspectRatio="none" aria-hidden="true">
          <path d="M4 .5 H102 A3.5 3.5 0 0 1 105.5 4 V8 A4.5 4.5 0 0 0 105.5 17 V21 A3.5 3.5 0 0 1 102 24.5 H4 A3.5 3.5 0 0 1 .5 21 V17 A4.5 4.5 0 0 0 .5 8 V4 A3.5 3.5 0 0 1 4 .5 Z" className="fill-promo-easter-bg stroke-promo-easter-border" />
        </svg>
        <span className="relative font-semibold">{children}</span>
      </span>;
    case "crucero_mega":
      return <span className={`${base} min-h-8 gap-[5px] py-1 pr-2.5 pl-2 text-[13px] leading-[1.2] text-white`}>
        <svg className={background} viewBox="0 0 140 32" preserveAspectRatio="none" aria-hidden="true">
          <path d={`${wave} V7 A7 7 0 0 0 133 0 H7 A7 7 0 0 0 0 7 Z`} className="fill-promo-ship" />
          <path d={wave} fill="none" className="stroke-promo-wave" strokeWidth="1.4" />
        </svg>
        <svg className="relative shrink-0" width="29" height="24" viewBox="0 0 32 24" fill="currentColor" aria-hidden="true">
          <path d="M12.6 4.6 13.2 2 H17.3 L18.5 3.7 Z M8.3 8.6 9.3 6.4 Q16.2 4.4 22.3 4.7 L23.9 6.4 Q16 6.6 8.3 8.6 Z M4.9 12.4 5.7 10.2 Q15.1 7.2 24.7 7.5 L26.5 9.3 Q15 9.2 4.9 12.4 Z" />
          <path fillRule="evenodd" d="M2 15 Q13 10 31 10 L25.2 18.5 C22.6 19.6 18.9 18.9 15.2 17.7 C10.7 16.3 6.9 16.7 3.4 18.4 Z M13.9 13.4 16.4 12.9 15.9 14.5 13.4 15 Z M18.2 12.7 20.7 12.3 20.2 13.9 17.7 14.3 Z M22.5 12.1 25 11.9 24.5 13.5 22 13.7 Z" />
          <path d="M3.2 21 C7.2 18.5 11.3 19 15.4 20.6 C20.1 22.5 24.1 22.8 28 20" fill="none" className="stroke-promo-wave" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="relative">{children}</span>
      </span>;
    case "ano_nuevo":
      return <span className={`${base} overflow-hidden rounded-[4px] text-[11px] leading-[1.3] max-[480px]:text-xs
        before:absolute before:-left-[5px] before:size-[9px] before:rounded-full after:absolute after:-right-[5px] after:size-[9px] after:rounded-full
        ${flash ? "bg-white/16 text-white before:bg-promo-notch after:bg-promo-notch"
          : "border border-promo-gold-border bg-promo-gold-bg text-promo-gold-ink before:border before:border-inherit before:bg-white after:border after:border-inherit after:bg-white"}`}>
        <span className={`grid shrink-0 place-items-center self-stretch border-r border-dashed py-[5px] pr-2 pl-[9px] ${flash ? "border-white/40" : "border-promo-gold-border text-promo-sparkles"}`}>
          <Sparkles aria-hidden="true" size={15} />
        </span>
        <span className="py-[5px] pr-2.5 pl-2">{children}</span>
      </span>;
    case "san_valentin":
      return <span className={`${base} gap-[7px] rounded-[7px] border border-promo-valentine-border bg-promo-valentine-bg py-1 pr-[11px] pl-[7px] text-xs leading-[1.3] text-promo-valentine-ink`}>
        <span className="relative h-[19px] w-[29px] shrink-0 border-r border-dashed border-promo-valentine-divider" aria-hidden="true">
          <Heart size={14} className="absolute -rotate-18 fill-promo-heart-light stroke-none" />
          <Heart size={18} strokeWidth={1.5} className="absolute top-0.5 left-[5px] rotate-12 fill-promo-heart stroke-promo-valentine-bg" />
        </span>
        <span>{children}</span>
      </span>;
    case "generica":
      return <span className={`min-w-0 max-w-full rounded-[3px] px-1.5 py-[3px] text-[10px] leading-[1.4] font-[650] wrap-anywhere max-[480px]:text-[11px] ${flash
        ? "bg-white/16 text-white" : cardStyle === "triple_incentivo" ? "bg-promo-tint text-white" : "border border-home-promo-border bg-home-promo-bg text-home-promo-ink"}`}>{children}</span>;
  }
}
