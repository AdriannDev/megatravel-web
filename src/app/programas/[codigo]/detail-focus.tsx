"use client";

import { useEffect } from "react";

/**
 * Focus on arrival (spec 017 D23): no fragment or #detalle-programa focuses the H1; #salidas scrolls to and focuses the
 * departures heading; any other fragment of the page (e.g. #descriptivo from the catalog card) only scrolls to it,
 * on arrival only, because the streamed page may not hold the target yet when the browser resolves the fragment.
 */
export function DetailFocus({ code }: { code: number }) {
  useEffect(() => {
    function focusHeading(event?: Event) {
      const { hash } = window.location;
      if (hash && hash !== "#salidas" && hash !== "#detalle-programa") {
        if (!event) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: "start" });
        return;
      }

      const departures = hash === "#salidas";
      const heading = departures
        ? document.getElementById("salidas-titulo") ?? document.getElementById("salidas")
        : document.getElementById("detalle-programa");
      if (!heading) return;

      if (departures) {
        heading.tabIndex = -1;
        heading.classList.add("focus-visible:outline-2", "focus-visible:outline-offset-2", "focus-visible:outline-home-navy");
      }
      if (hash) heading.scrollIntoView({ block: "start" });
      heading.focus({ preventScroll: true });
    }

    focusHeading();
    window.addEventListener("hashchange", focusHeading);
    return () => window.removeEventListener("hashchange", focusHeading);
  }, [code]);

  return null;
}
