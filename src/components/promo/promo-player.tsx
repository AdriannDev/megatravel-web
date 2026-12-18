import { useEffect, useRef, useState } from "react";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

// Promotions accept only the original YouTube and Vimeo formats. Program embeds have a different policy.
export function promoPlayer(source: string) {
  const url = new URL(source);
  if (url.port || /\.mp4$/i.test(url.pathname)) return;
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname;
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = (host === "vimeo.com" ? /^\/(\d+)\/?$/ : /^\/video\/(\d+)\/?$/).exec(path)?.[1];
    if (id) return { provider: "Vimeo", preview: `https://player.vimeo.com/video/${id}` };
    return;
  }
  if (!["youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) return;
  const id = host === "youtu.be" ? /^\/([\w-]+)\/?$/.exec(path)?.[1]
    : /^\/watch\/?$/.test(path) ? url.searchParams.get("v")
    : /^\/(?:shorts|embed|live)\/([\w-]+)\/?$/.exec(path)?.[1];
  if (id && /^[\w-]+$/.test(id)) return { provider: "YouTube", preview: `https://www.youtube-nocookie.com/embed/${id}` };
}

export function PromoPlayer({ source, provider, preview, embedsAllowed = true }: {
  source: string; provider: string; preview: string; embedsAllowed?: boolean;
}) {
  const [playingSource, setPlayingSource] = useState<string | null>(null);
  const player = useRef<HTMLIFrameElement>(null);
  const playing = embedsAllowed && playingSource === source;
  if (playingSource !== null && !playing) setPlayingSource(null);

  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);

  return (
    <div className="min-w-0 rounded-lg border border-web-border bg-web-surface p-4 font-sans text-web-ink print:hidden">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{provider}</p>
        <a href={source} target="_blank" rel="noopener noreferrer"
          className={`inline-flex min-h-11 min-w-11 items-center text-sm font-semibold text-web-brand underline ${focus}`}>
          Abrir en {provider}
        </a>
      </div>
      {playing ? (
        <iframe ref={player} src={preview} title={provider} width={640} height={360}
          sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy" allowFullScreen className={`aspect-video w-full rounded-lg ${focus}`} />
      ) : (
        <div className="grid aspect-video place-items-center rounded-lg border border-web-border">
          {embedsAllowed ? (
            <button type="button" onClick={() => setPlayingSource(source)}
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
