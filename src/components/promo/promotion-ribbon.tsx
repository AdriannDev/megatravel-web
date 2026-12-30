import type { ProgramJson } from "../../lib/content/export";

function textSize(text: string) {
  let width = 0;
  for (const char of text.toUpperCase()) {
    width += char === " " ? 4 : "MW@%".includes(char) || char.charCodeAt(0) > 127 ? 12 : 9;
  }
  return width <= 100 ? "short" : width <= 124 ? "medium" : "long";
}

export function PromotionRibbon({ cornerPromotion, newBadge }: Pick<ProgramJson, "cornerPromotion" | "newBadge">) {
  const flash = cornerPromotion?.style === "flash_sale";
  const triple = cornerPromotion?.style === "triple_incentivo";
  if (!flash && !triple && !newBadge) return null;

  const label = flash ? "Flash Sale" : triple ? cornerPromotion.label.trim() || "Triple Incentivo" : newBadge?.label.trim() || "NUEVO";
  const long = triple && Array.from(label).length > 18;
  const position = long
    ? "relative col-span-full w-full p-2"
    : "absolute -translate-x-1/2 -translate-y-1/2 -rotate-45";
  const variant = flash
    ? "top-9 left-9 min-h-[30px] w-[180px] bg-home-flash-highlight px-[30px] py-1.5 text-xs leading-[1.3] whitespace-nowrap text-home-ink"
    : triple
      ? `min-h-[30px] bg-promo-mint text-[11px] leading-[1.12] text-promo-ink ${long ? "" : "top-[43px] left-[43px] w-[200px] py-[5px] *:max-w-[84px]"}`
      : "top-9 left-9 min-h-[22px] w-[150px] bg-promo-red py-0.5 text-[7.5px] leading-[1.1] text-home-flash-highlight *:max-w-[68px] data-[text-size=short]:text-[10px] data-[text-size=medium]:text-[8.5px]";

  return (
    <span data-long={long || undefined} data-text-size={flash || triple ? undefined : textSize(label)}
      className={`pointer-events-none isolate z-[11] flex items-center justify-center overflow-hidden text-center font-extrabold tracking-[0.04em] text-balance uppercase wrap-anywhere shadow-promo-ribbon
        motion-safe:after:absolute motion-safe:after:inset-0 motion-safe:after:-z-10 motion-safe:after:animate-home-ribbon-shine motion-safe:after:bg-linear-to-r motion-safe:after:from-transparent motion-safe:after:from-20% motion-safe:after:via-white/50 motion-safe:after:to-transparent motion-safe:after:to-80% ${position} ${variant}`}>
      <span>{label}</span>
    </span>
  );
}
