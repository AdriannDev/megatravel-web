import React from "react";
import { homeCopy } from "../../lib/content/home-copy";
import { SocialIcon } from "./home-icons";

const backgrounds = {
  facebook: "bg-home-facebook",
  instagram: "bg-home-instagram",
  tiktok: "bg-black",
  youtube: "bg-home-youtube",
  linkedin: "bg-home-linkedin",
};

export function SocialProfilesStrip({ className = "" }: { className?: string }) {
  return (
    <section id="redes" aria-labelledby="redes-titulo"
      className={`my-5 min-[761px]:my-7 py-5 min-[761px]:py-7 bg-home-bg [clip-path:inset(0_-100vmax)] shadow-[0_0_0_100vmax_var(--color-home-bg)]
        flex items-center justify-between gap-2.5 min-[761px]:justify-center min-[761px]:gap-[22px] print:hidden ${className}`}>
      <p id="redes-titulo" className="text-[13.5px] leading-tight font-[650] tracking-[-0.2px] text-home-social-ink max-[761px]:max-w-[8em] min-[761px]:text-[17px]">
        {homeCopy.socialHeading}
      </p>
      <ul className="flex shrink-0 max-[761px]:-mr-1 min-[761px]:gap-2">
        {homeCopy.footer.social.map(([icon, label, href]) => (
          <li key={icon}>
            <a href={href} title={label} target="_blank" rel="noopener noreferrer"
              aria-label={`${label} de Mega Travel Perú${homeCopy.newTab}`}
              className="group grid size-10 place-items-center rounded-home-card text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy">
              <span className={`grid size-8 place-items-center rounded-home-card min-[761px]:size-9 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 ${backgrounds[icon]}`}>
                <SocialIcon name={icon} branded />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
