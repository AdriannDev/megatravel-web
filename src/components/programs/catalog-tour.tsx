"use client";

import { CircleHelp, X } from "lucide-react";
import React, { useLayoutEffect, useRef, useState } from "react";
import { homeCopy } from "../../lib/content/home-copy";

const copy = homeCopy.tour;
const margin = 14;
const gap = 18;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy";

function readTour(page: Element, index: number) {
  const mobile = window.innerWidth <= 760;
  const steps = copy.steps.map((step, order) => {
    if (step.id === "welcome") return { ...step, order, target: null };
    if (mobile && step.id === "range") return null;
    const compact = mobile && step.id === "filters";
    const matches = page.querySelectorAll<HTMLElement>(`[data-tour="${compact ? "mobile" : step.id}"]`);
    const target = Array.from(matches).find((element) => {
      const { width, height } = element.getBoundingClientRect();
      return width && height && getComputedStyle(element).visibility === "visible";
    });
    if (!target) return null;
    return { ...step, order, target, description: compact ? copy.mobileFilters : step.description };
  }).filter((step) => step !== null);
  const current = steps.find((step) => step.order >= index) ?? steps[steps.length - 1];
  return { page, steps, current, position: steps.indexOf(current) };
}

type TourState = ReturnType<typeof readTour>;

function stepBounds({ current, steps }: TourState) {
  if (!current.target) return null;
  const rect = current.target.getBoundingClientRect();
  let { right, bottom } = rect;
  // In list view the booking column shares the article with the image and details.
  if (current.id === "card" && current.target.tagName === "ARTICLE") {
    const booking = steps.find((step) => step.id === "actions")?.target?.parentElement?.getBoundingClientRect();
    if (booking) {
      if (booking.left > rect.left + 20) right = booking.left;
      else bottom = booking.top;
    }
  }
  return { top: rect.top, left: rect.left, right, bottom };
}

function placeTour(tour: TourState, box: HTMLElement, highlight: HTMLElement, scroll = true) {
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const space = height - box.offsetHeight - margin * 2 - gap;
  let rect = stepBounds(tour);
  if (rect && scroll) {
    const panel = tour.steps.find((step) => step.id === "filters")?.target;
    if (tour.current.id === "range" && panel) {
      const bounds = panel.getBoundingClientRect();
      const delta = rect.top < bounds.top ? rect.top - bounds.top : Math.max(0, rect.bottom - bounds.bottom);
      if (delta) panel.scrollTop += delta;
      rect = stepBounds(tour)!;
    }
    // Stop at the nearest edge that leaves room below, or at the sticky column's limit.
    let delta = Math.min(rect.top - inset - margin, Math.max(0, rect.bottom - margin - space));
    if (delta > 0 && panel?.dataset.tour === "filters" && (tour.current.id === "filters" || tour.current.id === "range")) {
      const available = panel.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).top);
      delta = Math.min(delta, Math.max(0, available));
    }
    const remaining = document.documentElement.scrollHeight - height - window.scrollY;
    const top = Math.max(-window.scrollY, Math.min(Math.ceil(delta), Math.max(0, remaining)));
    if (top) {
      window.scrollBy({ top, behavior: "instant" });
      rect = stepBounds(tour)!;
    }
  }

  const centre = rect ? (rect.left + rect.right) / 2 : width / 2;
  const left = Math.max(margin, Math.min(centre - box.offsetWidth / 2, width - box.offsetWidth - margin));
  let top = (height - box.offsetHeight) / 2;
  const hole = { left: width / 2, top: height / 2, width: 0, height: 0 };
  if (rect) {
    const above = rect.bottom > margin + space && rect.top >= height - margin - space;
    const start = Math.max(inset + 6, rect.top, above ? height - margin - space : 0);
    const end = Math.min(rect.bottom, above ? height : margin + space);
    top = above ? start - box.offsetHeight - gap : end + gap;
    hole.left = rect.left - 6;
    hole.top = start - 6;
    hole.width = rect.right - rect.left + 12;
    hole.height = Math.max(0, end - start) + 12;
  }
  Object.assign(highlight.style, {
    left: `${hole.left}px`, top: `${hole.top}px`, width: `${hole.width}px`, height: `${hole.height}px`,
  });
  box.style.left = `${left}px`;
  box.style.top = `${Math.max(margin, Math.min(top, height - margin - box.offsetHeight))}px`;
}

export function CatalogTour({ hydrated }: { hydrated: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [tour, setTour] = useState<TourState | null>(null);
  const open = !!tour;

  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!open || !modal) return;
    const opener = trigger.current;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    modal.showModal();
    next.current?.focus({ preventScroll: true });
    return () => {
      modal.close();
      root.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  useLayoutEffect(() => {
    const panel = box.current;
    const hole = highlight.current;
    if (!tour || !panel || !hole) return;
    const update = () => {
      const fresh = readTour(tour.page, tour.current.order);
      if (fresh.steps.length !== tour.steps.length || fresh.steps.some((step, i) => step.target !== tour.steps[i].target)) {
        setTour(fresh);
        return;
      }
      placeTour(tour, panel, hole);
    };
    placeTour(tour, panel, hole);
    const onScroll = () => placeTour(tour, panel, hole, false);
    const sizes = new ResizeObserver(update);
    sizes.observe(tour.page);
    sizes.observe(panel);
    for (const { target } of tour.steps) if (target) sizes.observe(target);
    const changes = new MutationObserver(update);
    changes.observe(tour.page, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class", "data-tour"] });
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    window.addEventListener("scroll", onScroll, { capture: true });
    return () => {
      sizes.disconnect();
      changes.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [tour]);

  function move(direction: number) {
    if (!tour) return;
    const step = tour.steps[tour.position + direction];
    if (step?.id === "welcome") next.current?.focus({ preventScroll: true });
    setTour(step ? readTour(tour.page, step.order) : null);
  }

  const label = <><CircleHelp size={19} aria-hidden="true" /><span className="max-[761px]:hidden">{copy.help}</span></>;
  const help = `inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-home-md text-[13px] font-semibold text-home-navy hover:text-home-blue hover:underline print:hidden ${focus}`;
  if (!hydrated) return <span aria-hidden="true" className={`${help} invisible`}>{label}</span>;
  return <>
    <button type="button" aria-label={copy.help} aria-haspopup="dialog" ref={trigger} className={help} onClick={() => {
      const page = trigger.current?.closest("#home-catalog-document");
      if (page) setTour(readTour(page, 0));
    }}>
      {label}
    </button>
    {tour && <dialog ref={dialog} id="catalog-tour" aria-label={copy.help} aria-describedby={tour.position === 0 ? "tour-step" : undefined}
      onCancel={(event) => { event.preventDefault(); setTour(null); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab" || event.target !== (event.shiftKey ? close.current : next.current)) return;
        event.preventDefault();
        (event.shiftKey ? next : close).current?.focus();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden overscroll-none border-0 bg-transparent p-0 font-home text-home-ink-body backdrop:bg-transparent print:hidden">
      <div ref={highlight} aria-hidden="true"
        className="absolute rounded-home-xl shadow-[0_0_0_150vmax_var(--color-home-backdrop)] opacity-70 transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none" />
      <div ref={box} className="absolute grid max-h-[calc(100dvh-72px)] w-[calc(100%-28px)] max-w-[340px] grid-cols-[1fr_auto] items-center gap-y-4 overflow-y-auto overscroll-contain rounded-home-xl bg-home-surface p-5 transition-[left,top] duration-200 ease-out motion-reduce:transition-none">
        <button type="button" ref={close} aria-label={copy.close} onClick={() => setTour(null)}
          className={`absolute top-1 right-1 grid size-11 place-items-center rounded-home-md text-home-muted hover:bg-home-bg hover:text-home-navy ${focus}`}>
          <X size={20} aria-hidden="true" />
        </button>
        <div id="tour-step" aria-live="polite" aria-atomic="true" className="col-span-full row-[1/3] grid grid-cols-subgrid grid-rows-subgrid items-center">
          <div className="col-span-full">
            <h2 className="pr-7 text-lg leading-tight font-bold text-balance text-home-ink">{tour.current.title}</h2>
            <p className="mt-2 text-sm leading-relaxed">{tour.current.description}</p>
          </div>
          <p className="text-xs font-semibold text-home-muted tabular-nums">{copy.progress(tour.position + 1, tour.steps.length)}</p>
        </div>
        <div className="col-start-2 row-start-2 flex items-center gap-1 text-sm font-semibold">
          <button type="button" disabled={!tour.position} onClick={() => move(-1)}
            className={`min-h-11 rounded-home-md px-3 text-home-navy enabled:hover:bg-home-blue-soft disabled:text-home-muted disabled:opacity-60 ${focus}`}>{copy.previous}</button>
          <button type="button" ref={next} onClick={() => move(1)}
            className={`min-h-11 rounded-home-md bg-home-blue px-4 text-white hover:bg-home-blue-hover ${focus}`}>
            {tour.position === tour.steps.length - 1 ? copy.finish : copy.next}
          </button>
        </div>
      </div>
    </dialog>}
  </>;
}
