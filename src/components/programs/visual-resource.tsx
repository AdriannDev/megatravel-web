"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { embedProvider, visualResource } from "../../lib/content/embed";
import { safeHttpsUrl } from "../../lib/content/format";
import { usePrivacy, useSocialEmbed } from "../public/privacy-state";
import { buttonBlue } from "./detail";
import type { ProgramCardImage } from "./program-card";

type VisualResourceProps = {
  embedUrl?: string | null;
  embedsAllowed?: boolean;
  visualImage?: ProgramCardImage | null;
  preload?: boolean;
  sizes?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

export function VisualResource({
  embedUrl, embedsAllowed = true, visualImage, preload,
  sizes = "(min-width: 1280px) 1248px, calc(100vw - 2rem)",
}: VisualResourceProps) {
  const source = safeHttpsUrl(embedUrl);
  const resource = source && visualResource(source);
  const { preferences } = usePrivacy();
  const { active: playing, activate } = useSocialEmbed(embedsAllowed && resource && !resource.mp4 ? source : null);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const player = useRef<HTMLIFrameElement>(null);
  const poster = visualImage?.url;
  const imageUrl = poster && /^\/(?![/\\])[^\s\\]*$/.test(poster) ? poster : safeHttpsUrl(poster);

  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);

  const image = visualImage && imageUrl && imageUrl !== failedImage && (
    <Image src={imageUrl} alt={visualImage.alt} width={visualImage.width ?? 640} height={visualImage.height ?? 360}
      sizes={sizes} preload={preload} className="aspect-video w-full rounded-lg bg-web-surface object-cover"
      onError={() => setFailedImage(imageUrl)} />
  );
  if (!source || !resource) return image || null;

  const provider = embedProvider(resource);
  const social = resource.mode === "Red social";
  return (
    <div className="min-w-0 rounded-home-lg border border-home-border bg-home-surface p-4 font-home text-home-ink print:hidden">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{provider}</p>
        <a href={source} target="_blank" rel="noopener noreferrer"
          className={`inline-flex min-h-11 min-w-11 items-center text-sm font-semibold text-web-brand underline ${focus}`}>
          Abrir en {provider}
        </a>
      </div>
      {resource.mp4 ? (
        <video aria-label={provider} controls preload="none" src={resource.preview} width={640} height={360}
          className={`aspect-video w-full rounded-lg bg-web-ink ${focus}`} />
      ) : playing ? (
        <iframe ref={player} src={resource.preview} title={provider} width={640} height={360}
          sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy" allowFullScreen className={`w-full rounded-lg ${social ? "aspect-[4/5]" : "aspect-video"} ${focus}`} />
      ) : social && embedsAllowed ? (
        <div className="grid gap-3 text-sm leading-relaxed text-home-ink-body">
          {image}
          {!preferences?.social && <p>Al cargar esta publicación te conectas con {provider}, que puede usar cookies.</p>}
          <button type="button" className={buttonBlue} onClick={activate}>
            {preferences?.social ? "Reproducir" : "Cargar contenido de"} {provider}
          </button>
        </div>
      ) : (
        <div className="grid aspect-video place-items-center rounded-lg border border-web-border">
          {image && <div className="col-start-1 row-start-1 w-full">{image}</div>}
          {embedsAllowed ? (
            <button type="button" onClick={activate}
              className={`z-10 col-start-1 row-start-1 min-h-11 min-w-11 rounded-lg bg-web-brand px-4 py-2 text-sm font-semibold text-web-on-brand ${focus}`}>
              Reproducir
            </button>
          ) : (
            <p className="z-10 col-start-1 row-start-1 mx-2 rounded-lg bg-web-surface p-2 text-center text-sm text-web-ink">
              Para reproducir este contenido, acepta las cookies de terceros
            </p>
          )}
        </div>
      )}
    </div>
  );
}
