"use client";

import { useEffect } from "react";

export function DetailFocus({ code }: { code: number }) {
  useEffect(() => {
    function focusHeading() {
      const { hash } = window.location;
      if (hash && hash !== "#salidas" && hash !== "#detalle-programa") return;

      const departures = hash === "#salidas";
      const heading = departures
        ? document.getElementById("salidas-titulo") ?? document.getElementById("salidas")
        : document.getElementById("detalle-programa");
      if (!heading) return;

      if (departures) {
        heading.tabIndex = -1;
        heading.classList.add("focus-visible:outline-2", "focus-visible:outline-offset-2", "focus-visible:outline-web-focus");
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
