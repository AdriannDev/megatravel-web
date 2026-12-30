"use client";

import React, { useEffect, useRef, useState } from "react";
import { homeCopy } from "../../lib/content/home-copy";
import { HomeIcon } from "./home-icons";

function BenefitIcon({ kind }: { kind: (typeof homeCopy.hero.benefits)[number][0] }) {
  if (kind === "trip") return <HomeIcon name="trip" className="size-8" strokeWidth={1.5} />;
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" className="size-8" aria-hidden="true">
      {kind === "ready" && <>
        <path d="M17 28H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v7M10 10h7M10 15h4M10 20h3" />
        <circle cx="23" cy="22" r="7" />
        <path className="benefit-icon-accent stroke-home-accent" d="M23 18v4l2.5 1.5" />
      </>}
      {kind === "earnings" && <>
        <rect x="3" y="4" width="26" height="24" rx="3" />
        <path d="M3 10h26M7 7h.01M10 7h.01M8 23v-3M13 23v-6M18 23v-4M23 23v-8" />
        <path className="benefit-icon-accent stroke-home-accent" d="m8 17 6-4 5 2 6-6M21 9h4v4" />
      </>}
      {kind === "media" && <>
        <path d="M4 12h24v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V12ZM4 12 2.5 6.5a1 1 0 0 1 .7-1.2L25 2a1 1 0 0 1 1.2.7l1.5 5.5L4 12ZM10 4.3l3 6.1M19 2.9l3 6.1" />
        <path className="benefit-icon-accent stroke-home-accent" d="m13 17 7 4-7 4v-8Z" />
      </>}
      {kind === "training" && <>
        <rect x="3" y="4" width="26" height="18" rx="2" />
        <path d="M16 22v6M11 29l5-3 5 3M8 9h7M8 13h4" />
        <path className="benefit-icon-accent stroke-home-accent" d="m17 16 3-4 3 2 3-6" />
      </>}
    </svg>
  );
}

export function HeroBenefits() {
  const { eyebrow, title, brand, benefits, benefitsLabel, hint, pause, resume, pauseLabel, resumeLabel } = homeCopy.hero;
  const list = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;

    const mobile = window.matchMedia("(width <= 760px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      const row = list.current;
      if (!mobile.matches || reducedMotion.matches || !row || row.matches(":focus-within, :active")) return;

      const first = row.children.item(0) as HTMLElement;
      const second = row.children.item(1) as HTMLElement;
      const step = second.offsetLeft - first.offsetLeft;
      if (step <= 0) return;

      const atEnd = row.scrollLeft >= row.scrollWidth - row.clientWidth - 1;
      row.scrollTo({ left: atEnd ? 0 : (Math.round(row.scrollLeft / step) + 1) * step, behavior: "smooth" });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section aria-labelledby="home-title" className="pt-7 pb-[22px] min-[761px]:pt-[43px] min-[761px]:pb-7">
      <div className="mb-[22px] grid max-w-[900px] min-[761px]:mb-7">
        <p className="flex items-center gap-2 text-[8px] font-[750] tracking-[1.7px] text-home-eyebrow min-[761px]:text-[9px]">
          <span aria-hidden="true" className="h-0.5 w-[22px] bg-home-accent" />{eyebrow}
        </p>
        <h1 id="home-title" className="mt-3 mb-3.5 text-[28px] leading-[1.18] font-[750] tracking-[-1.4px] text-home-ink-body max-[361px]:text-[31px] min-[761px]:mt-[15px] min-[761px]:text-[34px] min-[761px]:leading-[1.2] min-[761px]:tracking-[-1.6px] min-[1101px]:text-[clamp(30px,3.05vw,43px)] min-[1280px]:text-[46px]">
          {title}<br /><span className="text-home-blue">{brand}</span>
        </h1>
      </div>
      <ul ref={list} id="home-benefits" aria-label={benefitsLabel} tabIndex={0}
        className="relative flex min-w-0 snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain pt-1 pb-3 [-webkit-overflow-scrolling:touch] [scrollbar-color:var(--color-home-benefit-scrollbar)_transparent] [scrollbar-width:thin] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-home-navy min-[761px]:grid min-[761px]:grid-cols-3 min-[761px]:gap-x-[22px] min-[761px]:gap-y-3 min-[761px]:overflow-visible min-[761px]:py-0 min-[1051px]:grid-cols-5 [&::-webkit-scrollbar]:h-[3px] [&::-webkit-scrollbar-thumb]:rounded-[3px] [&::-webkit-scrollbar-thumb]:bg-home-benefit-scrollbar">
        {benefits.map(([icon, label]) => (
          <li key={icon} className="flex min-w-0 basis-[216px] shrink-0 snap-start items-center gap-3 text-[13px] leading-[1.35] font-[650] text-home-benefit">
            <span className="grid size-9 shrink-0 place-items-center text-home-accent"><BenefitIcon kind={icon} /></span>
            <span>{label}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 text-[11px] text-home-benefit-tools min-[761px]:hidden">
        <p className="inline-flex items-center gap-1.5"><HomeIcon name="moveHorizontal" className="size-[13px]" strokeWidth={2} />{hint}</p>
        <button type="button" aria-controls="home-benefits" aria-label={paused ? resumeLabel : pauseLabel}
          onClick={() => setPaused(value => !value)}
          className="inline-flex min-h-11 min-w-11 items-center gap-1.5 py-1.5 pl-3 text-home-navy focus-visible:outline-2 focus-visible:outline-home-navy motion-reduce:hidden [@media(scripting:none)]:hidden">
          <HomeIcon name={paused ? "play" : "pause"} className="size-3" strokeWidth={2} />
          {paused ? resume : pause}
        </button>
      </div>
    </section>
  );
}
