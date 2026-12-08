"use client";

import React, { useEffect, useRef, useState } from "react";
import { homeCopy } from "../../lib/content/home-copy";
import { HomeIcon } from "./home-icons";

export function HeroBenefits() {
  const { eyebrow, title, brand, benefits, hint, pause, resume } = homeCopy.hero;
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
    <section aria-labelledby="home-title" className="pb-6 pt-8 min-[761px]:pb-8 min-[761px]:pt-10">
      <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-home-navy">
        <span aria-hidden="true" className="h-0.5 w-[22px] bg-home-accent" />{eyebrow}
      </p>
      <h1 id="home-title" className="mt-2 text-[clamp(30px,3.05vw,43px)] leading-tight font-extrabold text-home-ink">
        {title} <span className="text-home-blue">{brand}</span>
      </h1>
      <ul ref={list} id="home-benefits" tabIndex={0}
        className="relative mt-5 flex min-w-0 max-w-full snap-x snap-mandatory gap-3 overflow-x-auto rounded-home-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy min-[761px]:grid min-[761px]:grid-cols-3 min-[1051px]:grid-cols-5">
        {benefits.map(([icon, label]) => (
          <li key={icon} className="flex basis-[216px] shrink-0 snap-start items-center gap-3 rounded-home-card border border-home-border-subtle bg-home-surface p-3 text-sm leading-snug font-semibold text-home-ink-body">
            <HomeIcon name={icon} className="size-6 shrink-0 text-home-accent" />{label}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-2 text-xs text-home-muted min-[761px]:hidden">
        <p>{hint}</p>
        <button type="button" aria-controls="home-benefits" onClick={() => setPaused(!paused)}
          className="min-h-11 min-w-11 rounded-home-sm px-2 font-semibold text-home-navy hover:underline focus-visible:outline-2 focus-visible:outline-home-navy motion-reduce:hidden [@media(scripting:none)]:hidden">
          {paused ? resume : pause}
        </button>
      </div>
    </section>
  );
}
