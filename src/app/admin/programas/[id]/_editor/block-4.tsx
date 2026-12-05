import { useState } from "react";
import { BlockField, blockInput, requiredText } from "./block-5";
import type { BlockEditing } from "./editor";
import { control } from "./general";

const groups = [["incluye", "Incluye"], ["no_incluye", "No incluye"], ["requisito", "Requisitos"]] as const;
type ListKind = (typeof groups)[number][0];
export type IncludesData = { items: { kind: ListKind | "condicion"; body: string }[]; embedUrl: string | null };
const modes = ["Red social", "Video", "Imagen", "Ocultar"] as const;
type Mode = (typeof modes)[number];
type Resource = { mode: "Red social" | "Video"; preview: string; mp4?: true };
const safeId = /^[\w-]+$/;

export function visualResource(value: string): Resource | undefined {
  let url: URL;
  try { url = new URL(value); } catch { return; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return;
  const host = url.hostname.replace(/^www\./, "");
  const [first, second, third] = url.pathname.split("/").slice(1);
  if (["youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) {
    const video = host === "youtu.be" ? first : first === "watch" ? url.searchParams.get("v") : second;
    if (video && safeId.test(video)) return { mode: "Video", preview: `https://www.youtube-nocookie.com/embed/${video}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const video = host === "vimeo.com" ? first : second;
    if (/^\d+$/.test(video ?? "")) return { mode: "Video", preview: `https://player.vimeo.com/video/${video}` };
  }
  if (host === "instagram.com" && ["p", "reel", "tv"].includes(first) && second && safeId.test(second)) {
    return { mode: "Red social", preview: `https://www.instagram.com/${first}/${second}/embed/` };
  }
  if (host === "tiktok.com") {
    const video = second === "video" || second === "v1" ? third : undefined;
    if (video && /^\d+$/.test(video)) return { mode: "Red social", preview: `https://www.tiktok.com/player/v1/${video}` };
  }
  if (["facebook.com", "m.facebook.com", "fb.watch"].includes(host) && first) {
    return { mode: "Red social", preview: `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(url.href)}` };
  }
  if (url.pathname.toLowerCase().endsWith(".mp4")) return { mode: "Video", preview: url.href, mp4: true };
}

function Preview({ resource, url }: { resource: Resource; url: string }) {
  return <div className="grid min-w-0 gap-2">
    {resource.mp4 ? <video src={resource.preview} controls preload="none" aria-label="Previsualización del recurso"
      width={480} height={270} className="aspect-video h-auto w-full" /> :
      <iframe src={resource.preview} title="Previsualización del recurso" width={480} height={270} loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation"
        allowFullScreen className="aspect-video h-auto w-full" />}
    <a href={url} target="_blank" rel="noopener noreferrer" className={`${control} flex items-center underline`}>Abrir recurso en otra pestaña</a>
  </div>;
}

function ResourceEditor({ saved, editing }: { saved: string | null; editing?: BlockEditing }) {
  const [url, setUrl] = useState(saved ?? "");
  const [mode, setMode] = useState<Mode>(() => saved ? visualResource(saved)?.mode ?? "Video" : "Ocultar");
  const resource = visualResource((editing ? url : saved ?? "").trim());
  if (!editing) return <div className="grid min-w-0 gap-2"><h3 className="font-semibold">Recurso visual</h3>
    {resource && saved ? <><p>{resource.mode}</p><Preview resource={resource} url={saved} /></> : <p className="wrap-anywhere">{saved || "Ocultar"}</p>}
  </div>;
  const showsUrl = mode === "Video" || mode === "Red social";
  const valid = resource?.mode === mode;
  const message = !url.trim() ? requiredText : !valid ? "Introduce una URL de un proveedor de este tipo" : undefined;
  const stage = (nextMode: Mode, nextUrl: string) => {
    if (nextMode === "Imagen") editing.stage("embedUrl", undefined);
    else if (nextMode === "Ocultar") editing.stage("embedUrl", { value: null });
    else editing.stage("embedUrl", visualResource(nextUrl.trim())?.mode === nextMode ? { value: nextUrl.trim() } : null);
  };
  return <fieldset data-editor-group="embedUrl" tabIndex={-1} className="grid min-w-0 gap-2">
    <legend className="font-semibold">Recurso visual</legend>
    <label className="grid gap-2">Tipo de recurso
      <select value={mode} disabled={editing.blocked} className={blockInput} onChange={(event) => {
        const next = event.target.value as Mode;
        setMode(next);
        stage(next, url);
      }}>{modes.map((name) => <option key={name}>{name}</option>)}</select>
    </label>
    {mode === "Imagen" && <p>Llega con la Biblioteca Visual</p>}
    {showsUrl && <>
      <p>{mode === "Red social" ? "Instagram, TikTok o Facebook" : "YouTube, Vimeo o MP4"}</p>
      <BlockField label="URL" value={url} readOnly={editing.blocked} error={message} showError={editing.failed === "embedUrl"}
        change={(value) => { setUrl(value); stage(mode, value); }} />
      {valid && <Preview resource={resource} url={url.trim()} />}
    </>}
    <button type="button" className={control} disabled={editing.blocked || !editing.isDirty("embedUrl")} onClick={() => editing.save("embedUrl")}>Guardar cambios</button>
  </fieldset>;
}

export default function Block4({ data, editing }: { data: IncludesData; editing?: BlockEditing }) {
  const [texts, setTexts] = useState(() => Object.fromEntries(groups.map(([kind]) =>
    [kind, data.items.filter((item) => item.kind === kind).map(({ body }) => body).join("\n")])) as Record<ListKind, string>);
  return <div className="grid min-w-0 gap-4 md:grid-cols-2">
    <fieldset data-editor-group="lists" tabIndex={-1} className="grid min-w-0 gap-2">
      <legend className="font-semibold">Listas</legend>
      {editing && <p>Una entrada por línea.</p>}
      {groups.map(([kind, name]) => {
        if (!editing) {
          const items = data.items.filter((item) => item.kind === kind);
          return <div key={kind} className="wrap-anywhere"><h3 className="font-semibold">{name}</h3>
            {items.length ? <ul className="list-inside list-disc">{items.map(({ body }, index) => <li key={index}>{body}</li>)}</ul> : <p>Sin datos</p>}
          </div>;
        }
        return <BlockField key={kind} label={name} multiline value={texts[kind]} readOnly={editing.blocked} change={(text) => {
          const next = { ...texts, [kind]: text };
          setTexts(next);
          const rows = groups.flatMap(([kind]) => next[kind].split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean)
            .map((body) => ({ kind, body })));
          editing.stage("lists", { rows: [...rows, ...data.items.filter((item) => item.kind === "condicion").map(({ kind, body }) => ({ kind, body }))] });
        }} />;
      })}
      {editing && <button type="button" className={control} disabled={editing.blocked || !editing.isDirty("lists")} onClick={() => editing.save("lists")}>Guardar cambios</button>}
    </fieldset>
    <ResourceEditor saved={data.embedUrl} editing={editing} />
  </div>;
}
