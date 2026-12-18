"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { resolveEmbedUrl, visualResource } from "../../lib/content/embed";
import { safeHttpsUrl } from "../../lib/content/format";
import { usePrivacy, useSocialEmbed } from "../public/privacy-state";
import type { ProgramCardImage } from "./program-card";

import { SocialPost } from "./social-post";

type VisualResourceProps = {
  title?: string;
  embedUrl?: string | null;
  embedsAllowed?: boolean;
  fitSection?: boolean;
  visualImage?: ProgramCardImage | null;
  posterUrl?: string | null;
  galleryUrl?: string | null;
  cardUrl?: string | null;
  preload?: boolean;
  sizes?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

export function VisualResource({
  title = "", embedUrl, embedsAllowed = true, fitSection = false, visualImage, posterUrl, galleryUrl, cardUrl, preload,
  sizes = "(min-width: 1280px) 1248px, calc(100vw - 2rem)",
}: VisualResourceProps) {
  const source = safeHttpsUrl(embedUrl);
  const resource = resolveEmbedUrl(embedUrl ?? "");
  const { preferences } = usePrivacy();
  const { active, activate } = useSocialEmbed(embedsAllowed && !("error" in resource) ? source : null);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const player = useRef<HTMLIFrameElement>(null);
  const notice = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const imageUrl = safeHttpsUrl(visualImage?.url);
  if (!active && status !== null) setStatus(null);
  const loading = active && status === "loading";
  const playing = active && (loading || status === "ready");
  const error = active && status === "error";

  useEffect(() => {
    if (!loading) return;
    player.current?.focus();
    const timeout = setTimeout(() => setStatus("error"), 15000);
    return () => clearTimeout(timeout);
  }, [loading]);

  useEffect(() => {
    if (error) toggle.current?.focus({ preventScroll: true });
  }, [error]);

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
  const cover = [imageUrl, ...thumbnails, safeHttpsUrl(posterUrl), safeHttpsUrl(galleryUrl), safeHttpsUrl(cardUrl)]
    .find((url) => url && !failed.includes(url));
  const publication = provider === "Instagram" || provider === "Facebook";
  const grow = social && fitSection;
  const coverSizes = grow
    ? publication ? "(max-width: 760px) 304px, min(43vw, 407px)" : "(max-width: 760px) 288px, min(43vw, 439px)"
    : social ? "304px" : sizes;
  const action = provider === "Instagram" && preview.includes("/p/") ? "Ver publicación" : "Ver video";
  const needsConsentNotice = !preferences?.social;
  const message = !embedsAllowed ? "Para reproducir este contenido, acepta las cookies de terceros"
    : error ? "No se pudo cargar el recurso" : null;
  const media = (
    <div className="relative size-full min-h-0 overflow-hidden bg-home-navy">
      {cover && <Image key={cover} src={cover} alt="" fill sizes={coverSizes}
        loading="lazy" fetchPriority="low" className="object-cover" onError={() => setFailed([...failed, cover])} />}
      <button ref={toggle} type="button" aria-label={`${action} de ${provider}`} aria-describedby={notice}
        disabled={!embedsAllowed} onClick={() => { activate(); setStatus("loading"); }}
        className="absolute inset-0 grid place-items-center text-white enabled:cursor-pointer focus-visible:z-[1] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">
        {embedsAllowed && <span className={publication ? "drop-shadow-[0_1px_4px_rgb(0_0_0/0.65)]" :
          "grid size-16 place-items-center rounded-full border border-white/70 bg-black/55"}>
          <Play fill="currentColor" className={publication ? "size-10" : "ml-1 size-7"} aria-hidden="true" />
        </span>}
        {message && <span className="absolute inset-x-3 top-1/4 z-[1] rounded bg-black/85 px-2 py-2 text-sm">{message}</span>}
      </button>
    </div>
  );
  const post = (
    <div className={`mx-auto w-full min-w-0 print:hidden
      ${publication ? "max-w-[304px]" : social ? "max-w-72" : ""}
      ${grow ? publication ? "min-[761px]:max-w-[calc(clamp(584px,90cqh,780px)*304/584)]" : "min-[761px]:max-w-[calc(clamp(512px,90cqh,780px)*9/16)]" : ""}`}>
      <div className={`relative grid w-full place-items-center overflow-hidden ${playing ? "bg-black" : ""} font-sans text-web-ink ${publication ? "" : "rounded-2xl"}`}
        style={{ aspectRatio: publication ? "304 / 584" : social ? "9 / 16" : aspectRatio }}>
        {playing ? <iframe ref={player} src={preview} title={provider} sandbox={sandbox} allow={allow}
          referrerPolicy={referrerPolicy} allowFullScreen loading="lazy"
          className={social && !vertical ? "absolute aspect-video w-full" : "absolute size-full"}
          onLoad={() => setStatus("ready")} onError={() => setStatus("error")} />
          : <SocialPost provider={provider} source={source} title={title}>{media}</SocialPost>}
        <p id={notice} role="status" className="sr-only">
          {loading ? "Cargando recurso…" : !playing && [message, `Se conectará con ${provider}`].filter(Boolean).join(". ")}
        </p>
      </div>
      {needsConsentNotice && <p className={`mt-2 text-sm text-home-ink-body print:hidden${playing ? " invisible" : ""}`}>
        Al reproducir te conectas con {provider}, que puede usar cookies.
      </p>}
    </div>
  );
  if (!grow) return post;
  const intrinsicHeight = publication
    ? needsConsentNotice ? "min-[761px]:[contain-intrinsic-height:640px]" : "min-[761px]:[contain-intrinsic-height:584px]"
    : needsConsentNotice ? "min-[761px]:[contain-intrinsic-height:568px]" : "min-[761px]:[contain-intrinsic-height:512px]";
  // Let the lists set the row height without the growing post feeding back into it.
  return <div className={`grid min-w-0 self-stretch items-center print:hidden min-[761px]:[container-type:size] ${intrinsicHeight}`}>
    {post}
  </div>;
}
