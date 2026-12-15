"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { resolveEmbedUrl, visualResource } from "../../lib/content/embed";
import { safeHttpsUrl } from "../../lib/content/format";
import type { ProgramCardImage } from "./program-card";

import { SocialPost } from "./social-post";

type VisualResourceProps = {
  title?: string;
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
  title = "", embedUrl, embedsAllowed = true, visualImage, posterUrl, cardUrl, preload,
  sizes = "(min-width: 1280px) 1248px, calc(100vw - 2rem)",
}: VisualResourceProps) {
  const source = safeHttpsUrl(embedUrl);
  const resource = resolveEmbedUrl(embedUrl ?? "");
  const [session, setSession] = useState<{ source: string; status: "loading" | "ready" | "error" } | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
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

  const image = visualImage && imageUrl && !failed.includes(imageUrl) && (
    <Image src={imageUrl} alt={visualImage.alt} width={visualImage.width ?? 640} height={visualImage.height ?? 360}
      sizes={sizes} preload={preload} fetchPriority={preload ? undefined : "low"} className="h-auto w-full rounded-lg bg-web-surface print:hidden"
      onError={() => setFailed([...failed, imageUrl])} />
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
  const social = provider !== "Vimeo";
  const vertical = aspectRatio === "9 / 16";
  const thumbnails = provider === "YouTube"
    ? (vertical ? ["oardefault", "maxresdefault", "hqdefault"] : ["maxresdefault", "hqdefault"])
      .map((size) => `https://i.ytimg.com/vi/${preview.split("/").at(-1)}/${size}.jpg`)
    : [];
  const cover = [imageUrl, ...thumbnails, safeHttpsUrl(posterUrl), safeHttpsUrl(cardUrl)]
    .find((url) => url && !failed.includes(url));
  const post = (provider === "Instagram" && preview.includes("/p/")) ||
    (provider === "Facebook" && preview.includes("/plugins/post.php"));
  const action = post ? "Ver publicación" : "Ver video";
  return (
    <div className={`mx-auto w-full min-w-0 font-sans text-web-ink print:hidden ${social ? "max-w-72" : ""}`}>
      <div className="relative" style={{ aspectRatio: social ? "9 / 16" : aspectRatio }}>
        <div className={`absolute inset-0 grid place-items-center overflow-hidden rounded-2xl ${playing ? "bg-black" : "bg-home-navy"}`}>
          {!playing && cover && <Image key={cover} src={cover} alt="" fill sizes={social ? "288px" : sizes}
            loading="lazy" fetchPriority="low" className="object-cover" onError={() => setFailed([...failed, cover])} />}
          {!playing && social && <SocialPost provider={provider} source={source} title={title} />}
          {playing && <iframe ref={player} src={preview} title={provider} sandbox={sandbox} allow={allow}
            referrerPolicy={referrerPolicy} allowFullScreen loading="lazy"
            className={social && !vertical ? "aspect-video w-full" : "size-full"}
            onLoad={() => setSession({ source, status: "ready" })} onError={() => setSession({ source, status: "error" })} />}
        </div>
        {embedsAllowed && <button ref={toggle} type="button" aria-label={playing ? undefined : `${action} de ${provider}`} onClick={() => {
          setSession(playing ? null : { source, status: "loading" });
          if (playing) toggle.current?.focus();
        }} className={`absolute ${focus} ${playing
          ? "top-full left-0 min-h-11 text-sm font-semibold text-web-brand underline"
          : "inset-0 grid place-items-center rounded-2xl"}`}>
          {playing ? "Cerrar" : <span className="grid size-16 place-items-center rounded-full border border-white/70 bg-black/55 text-white">
            <Play fill="currentColor" className="ml-1 size-7" aria-hidden="true" />
          </span>}
        </button>}
      </div>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <p role="status" className={playing ? "sr-only" : "text-xs"}>
          {loading ? "Cargando recurso…" : session?.status === "error" ? "No se pudo cargar el recurso" :
            !embedsAllowed ? "Para reproducir este contenido, acepta las cookies de terceros" :
              !playing && `Se conectará con ${provider}`}
        </p>
        <a href={source} target="_blank" rel="noopener noreferrer" className={`ml-auto shrink-0 ${linkStyle}`}>Ver en {provider}{newTab}</a>
      </div>
    </div>
  );
}
