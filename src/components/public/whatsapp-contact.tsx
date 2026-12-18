import React from "react";
import { homeCopy } from "../../lib/content/home-copy";
import { HomeIcon } from "./home-icons";

export function WhatsAppContact({ href, desktopOnly = false }: { href: string | null; desktopOnly?: boolean }) {
  if (!href) return null;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className={`group fixed right-3 bottom-[calc(1rem+var(--cookie-notice-height,0px))] z-20 flex min-h-[50px] min-w-[50px] items-center justify-end rounded-full bg-home-whatsapp text-white shadow-home-whatsapp hover:bg-home-whatsapp-hover focus-visible:bg-home-whatsapp-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy min-[761px]:top-1/2 min-[761px]:right-5 min-[761px]:bottom-auto min-[761px]:min-h-14 min-[761px]:min-w-14 min-[761px]:-translate-y-1/2 print:hidden ${desktopOnly ? "max-[761px]:hidden" : ""}`}>
      <span className="max-w-0 overflow-hidden whitespace-nowrap motion-safe:transition-[max-width] group-hover:max-w-44 group-focus-visible:max-w-44">
        <span className="block pl-4 text-xs leading-tight">{homeCopy.whatsapp.question}</span>
        <span className="block pl-4 text-sm leading-tight font-bold">{homeCopy.whatsapp.action}</span>
      </span>
      <HomeIcon name="whatsapp" strokeWidth={1.4} className="mx-3 size-[26px] shrink-0 min-[761px]:mx-[15px]" />
    </a>
  );
}
