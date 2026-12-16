"use client";

import Image from "next/image";
import React from "react";
import { safeHttpsUrl } from "../../lib/content/format";
import type { AirlineDisplay, CountryDisplay } from "../../lib/content/public-catalog-params";

// Kept in sync with public/flags by flags.test.ts, including in client components.
const codes = new Set(`ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz
ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr
ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp
ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz
na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw
sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz
ua ug um us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw`.split(/\s+/));

export function flagPath(iso2: string | null) {
  if (!iso2 || !/^[a-z]{2}$/i.test(iso2)) return null;
  const code = iso2.toLowerCase();
  return codes.has(code) ? `/flags/${code}.svg` : null;
}

const decorative = {
  loading: "lazy", fetchPriority: "low",
  onError: (event: React.SyntheticEvent<HTMLImageElement>) => { event.currentTarget.style.visibility = "hidden"; },
} as const;
const label = "inline-flex min-w-0 max-w-full items-center gap-1.5 align-middle wrap-anywhere";

export function CountryName({ name, iso2 }: CountryDisplay) {
  const src = flagPath(iso2);
  if (!src) return <span className={label}>{name}</span>;
  return <span className={label}>
    <span aria-hidden="true" className="h-[15px] w-5 shrink-0">
      <Image key={src} alt="" {...decorative} src={src} width={20} height={15} unoptimized className="rounded-[2px]" />
    </span>
    <span>{name}</span>
  </span>;
}

export function AirlineName({ name, logoUrl, logoBg, compact }: Pick<AirlineDisplay, "name"> &
  Partial<Pick<AirlineDisplay, "logoUrl" | "logoBg">> & { compact?: boolean }) {
  const src = safeHttpsUrl(logoUrl);
  if (!src && !compact) return <span className={label}>{name}</span>;
  return <span className={compact ? "flex items-center gap-1 wrap-anywhere" : label}>
    <span aria-hidden="true" className={compact ? "size-4 shrink-0" : "h-5 w-9 shrink-0"}>
      {src && <Image key={src} alt="" {...decorative} src={src} width={compact ? 16 : 36} height={compact ? 16 : 20}
        className="h-full w-full rounded-[3px] object-contain"
        style={logoBg && /^#[0-9a-f]{6}$/i.test(logoBg) ? { backgroundColor: logoBg } : undefined} />}
    </span>
    <span>{name}</span>
  </span>;
}
