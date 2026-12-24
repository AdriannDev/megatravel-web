"use client";

import { useEffect } from "react";

export function DetailFocus({ code }: { code: number }) {
  useEffect(() => {
    let openedForPrint: HTMLDetailsElement[] = [];
    function beforePrint() {
      openedForPrint.push(...document.querySelectorAll<HTMLDetailsElement>("#detalle details:not([open])"));
      for (const item of openedForPrint) item.open = true;
    }
    function afterPrint() {
      for (const item of openedForPrint) item.open = false;
      openedForPrint = [];
    }

    function focusHeading(event?: Event) {
      const { hash } = window.location;
      if (hash && hash !== "#salidas" && hash !== "#detalle-programa") {
        const target = document.getElementById(decodeURIComponent(hash.slice(1)));
        const details = target?.querySelector<HTMLDetailsElement>(":scope > div > details");
        if (details) details.open = true;
        if (!event || details) target?.scrollIntoView({ block: "start" });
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
      if (hash) target.scrollIntoView({ block: "start" });
      heading.focus({ preventScroll: true });
    }

    // Clicking the current fragment again does not fire hashchange.
    function repeatAnchor(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const href = event.target.closest('a[href^="#"]')?.getAttribute("href");
      if (href === window.location.hash) focusHeading(event);
    }

    focusHeading();
    window.addEventListener("hashchange", focusHeading);
    window.addEventListener("click", repeatAnchor);
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("hashchange", focusHeading);
      window.removeEventListener("click", repeatAnchor);
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, [code]);

  return null;
}
