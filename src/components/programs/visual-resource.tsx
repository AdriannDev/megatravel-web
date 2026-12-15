"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { resolveEmbedUrl, visualResource } from "../../lib/content/embed";
import { safeHttpsUrl } from "../../lib/content/format";
import type { ProgramCardImage } from "./program-card";

type VisualResourceProps = {
  context?: "program" | "promo";
  embedUrl?: string | null;
  embedsAllowed?: boolean;
  visualImage?: ProgramCardImage | null;
  posterUrl?: string | null;
  cardUrl?: string | null;
  preload?: boolean;
  sizes?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

export function VisualResource({
  context = "promo", embedUrl, embedsAllowed = true, visualImage, posterUrl, cardUrl, preload,
  sizes = "(min-width: 1280px) 1248px, calc(100vw - 2rem)",
}: VisualResourceProps) {
  const source = safeHttpsUrl(embedUrl);
  const resource = resolveEmbedUrl(embedUrl ?? "");
  const [session, setSession] = useState<{ source: string; status: "loading" | "ready" | "error" } | null>(null);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const player = useRef<HTMLIFrameElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const imageUrl = safeHttpsUrl(visualImage?.url);
  // Consent (007) gates the session, including an already mounted player.
  if (session && (!embedsAllowed || session.source !== source)) setSession(null);
  const loading = session?.status === "loading";
  const playing = loading || session?.status === "ready";

  useEffect(() => {
    if (!loading || !source) return;
    player.current?.focus();
    const timeout = setTimeout(() => setSession({ source, status: "error" }), 15000);
    return () => clearTimeout(timeout);
  }, [loading, source]);

  const image = visualImage && imageUrl && imageUrl !== failedImage && (
    <Image src={imageUrl} alt={visualImage.alt} width={visualImage.width ?? 640} height={visualImage.height ?? 360}
      sizes={sizes} preload={preload} className="h-auto w-full rounded-lg bg-web-surface print:hidden"
      onError={() => setFailedImage(imageUrl)} />
  );
  if (!source) return image || null;
  const linkStyle = `inline-flex min-h-11 items-center text-sm font-semibold text-web-brand underline ${focus}`;
  const newTab = <span className="sr-only"> (se abre en una pestaña nueva)</span>;
  if ("error" in resource) {
    if (visualResource(embedUrl ?? "")?.mp4) return (
      <video aria-label="Video MP4" controls preload="none" playsInline src={source} width={640} height={360}
        className={`aspect-video w-full rounded-lg bg-web-ink print:hidden ${focus}`} />
    );
    return <div className="grid min-w-0 print:hidden">{image}
      <a href={source} target="_blank" rel="noopener noreferrer" className={linkStyle}>Abrir recurso{newTab}</a>
    </div>;
  }

  const { provider, preview, sandbox, allow, aspectRatio, referrerPolicy } = resource;
  const facade = context === "program" && !playing;
  const photo = imageUrl ?? safeHttpsUrl(posterUrl);
  const cover = photo ?? safeHttpsUrl(cardUrl);
  const post = (provider === "Instagram" && preview.includes("/p/")) ||
    (provider === "Facebook" && preview.includes("/plugins/post.php"));
  const action = post ? "Ver publicación" : "Ver video";
  return (
    <div className={`mx-auto w-full min-w-0 overflow-hidden rounded-lg border border-web-border bg-web-surface font-sans text-web-ink print:hidden ${aspectRatio === "9 / 16" ? "max-w-[360px]" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 px-3">
        <p className={playing ? "invisible" : "font-semibold"}>{provider}</p>
        <a href={source} target="_blank" rel="noopener noreferrer" className={linkStyle}>Abrir en {provider}{newTab}</a>
      </div>
      <div className="relative grid place-items-center bg-home-navy text-center text-sm text-white" style={{ aspectRatio }}>
        {facade && cover && cover !== failedImage && <>
          <Image src={cover} alt="" fill sizes={sizes} loading="lazy" fetchPriority="low" className="object-cover"
            onError={() => setFailedImage(cover)} />
          <div className={`absolute inset-0 ${photo ? "bg-black/60" : "bg-black/80"}`} />
        </>}
        {playing && <iframe ref={player} src={preview} title={provider} sandbox={sandbox} allow={allow}
          referrerPolicy={referrerPolicy} allowFullScreen className="absolute inset-0 size-full" loading="lazy"
          onLoad={() => setSession({ source, status: "ready" })} onError={() => setSession({ source, status: "error" })} />}
        <div className={playing ? "absolute -top-11 left-0" : "relative grid justify-items-center gap-2 px-2"}>
          <p role="status" className={loading ? "absolute left-2 top-12 w-max rounded-md bg-home-navy p-2" : facade ? "order-last px-2 text-sm" : "px-2"}>
            {loading ? "Cargando recurso…" : session?.status === "error" ? "No se pudo cargar el recurso" :
              !embedsAllowed ? "Para reproducir este contenido, acepta las cookies de terceros" :
                facade ? `Se conectará con ${provider}` : !playing && `Se abrirá una conexión con ${provider}.`}
          </p>
          {embedsAllowed && <button ref={toggle} type="button" aria-label={facade ? `${action} de ${provider}` : undefined} onClick={() => {
            setSession(playing ? null : { source, status: "loading" });
            if (playing) toggle.current?.focus();
          }} className={facade
            ? "inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-2 font-semibold text-home-navy hover:bg-home-outline-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            : `min-h-11 min-w-11 rounded-lg bg-web-brand px-3 py-2 font-semibold text-web-on-brand ${focus}`}>
            {playing ? "Cerrar" : facade ? <>{!post && <span aria-hidden="true">▶&#xfe0e;</span>}{action}</> : "Reproducir"}
          </button>}
        </div>
      </div>
    </div>
  );
}
