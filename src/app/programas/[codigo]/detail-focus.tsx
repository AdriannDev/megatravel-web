"use client";

import { useEffect } from "react";

export function DetailFocus({ code }: { code: number }) {
  useEffect(() => {
    let openedForPrint: HTMLDetailsElement[] = [];
    let cancelArrival: (() => void) | undefined;
    let restoreConditionsSpace: (() => void) | undefined;
    function beforePrint() {
      openedForPrint.push(...document.querySelectorAll<HTMLDetailsElement>("#detalle details:not([open])"));
      for (const item of openedForPrint) item.open = true;
    }
    function afterPrint() {
      for (const item of openedForPrint) item.open = false;
      openedForPrint = [];
    }

    function scrollToSection(target: HTMLElement, event?: Event) {
      const align = () => {
        const bar = target.id === "salidas" ? target.previousElementSibling : null;
        const barHeight = bar && getComputedStyle(bar).position === "sticky" ? bar.getBoundingClientRect().height : 0;
        if (barHeight > 0) {
          // Round up to reach the sticky threshold at fractional section coordinates.
          const top = window.scrollY + target.getBoundingClientRect().top - barHeight;
          window.scrollTo({ top: Math.ceil(top) });
          return;
        }
        if (target.id === "condiciones") {
          // A short last section can reach the end of the page before it clears the header.
          const root = document.documentElement;
          const scrollPadding = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
          const section = getComputedStyle(target);
          const scrollMargin = Number.parseFloat(section.scrollMarginTop) || 0;
          const missing = Math.ceil(target.getBoundingClientRect().top + window.scrollY +
            root.clientHeight - root.scrollHeight - scrollPadding - scrollMargin);
          if (missing > 0) {
            const originalPadding = target.style.paddingBottom;
            restoreConditionsSpace ??= () => { target.style.paddingBottom = originalPadding; };
            target.style.paddingBottom = `${Number.parseFloat(section.paddingBottom) + missing}px`;
          }
        }
        target.scrollIntoView({ block: "start" });
      };
      if (event) {
        align();
        return;
      }

      // Hydration can shorten the departures list and move anchors after this effect.
      // Let the updated layout paint before scrolling, including in reduced-motion mode.
      const pending = new AbortController();
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          pending.abort();
          cancelArrival = undefined;
          align();
        });
      });
      const cancel = () => {
        cancelAnimationFrame(frame);
        pending.abort();
        cancelArrival = undefined;
      };
      cancelArrival = cancel;
      const options = { passive: true, signal: pending.signal };
      window.addEventListener("wheel", cancel, options);
      window.addEventListener("pointerdown", cancel, options);
      window.addEventListener("touchmove", cancel, options);
      window.addEventListener("keydown", (key) => {
        if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(key.key)) cancel();
      }, options);
    }

    function focusHeading(event?: Event) {
      if (event) cancelArrival?.();
      const { hash } = window.location;
      if (hash && hash !== "#salidas" && hash !== "#detalle-programa") {
        const target = document.getElementById(decodeURIComponent(hash.slice(1)));
        const details = target?.querySelector<HTMLDetailsElement>(":scope > div > details");
        if (details) {
          details.open = true;
          details.removeAttribute("data-anchor-pending");
        }
        if (target && (!event || details || target.id === "condiciones")) scrollToSection(target, event);
        return;
      }

      const departures = hash === "#salidas";
      const target = document.getElementById(departures ? "salidas" : "detalle-programa");
      if (!target) return;
      const heading = departures ? document.getElementById("salidas-titulo") ?? target : target;

      if (departures) {
        heading.tabIndex = -1;
        heading.classList.add("focus-visible:outline-2", "focus-visible:outline-offset-2", "focus-visible:outline-home-navy");
      }
      if (hash) scrollToSection(target, event);
      heading.focus({ preventScroll: true });
    }

    // Clicking the current fragment again does not fire hashchange.
    function repeatAnchor(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const href = event.target.closest('a[href^="#"]')?.getAttribute("href");
      if (href !== window.location.hash) return;
      if (href === "#salidas" && document.getElementById("salidas")) event.preventDefault();
      focusHeading(event);
    }

    focusHeading();
    window.addEventListener("hashchange", focusHeading);
    window.addEventListener("click", repeatAnchor);
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      cancelArrival?.();
      restoreConditionsSpace?.();
      window.removeEventListener("hashchange", focusHeading);
      window.removeEventListener("click", repeatAnchor);
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, [code]);

  return null;
}
