"use client";

import { type ReactNode, useEffect, useRef } from "react";

export function SiteHeader({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = ref.current;
    const strip = header?.previousElementSibling;
    if (!header || !strip) return;
    // Edge contact still counts as an intersection when the strip ends exactly at y = 0.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) delete header.dataset.stuck;
        else header.dataset.stuck = "";
      }
    }, { rootMargin: "-1px 0px 0px" });
    observer.observe(strip);
    return () => observer.disconnect();
  }, []);

  return <header ref={ref} className={className}>{children}</header>;
}
