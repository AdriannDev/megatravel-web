import {
  Bookmark, Disc3, Ellipsis, EllipsisVertical, Forward, Globe, Heart, MessageCircle, MessageCircleMore,
  MessageSquare, Music2, Plus, Repeat2, Send, ThumbsDown, ThumbsUp,
} from "lucide-react";
import type { ReactNode } from "react";
import type { EmbedProvider } from "../../lib/content/embed";
import { homeCopy } from "../../lib/content/home-copy";
import { SocialIcon } from "../public/home-icons";

type Network = Exclude<EmbedProvider, "Video MP4">;

const avatar = <span aria-hidden="true" className="block size-7 shrink-0 rounded-full bg-white bg-[url('/favicon-megatravel.png')] bg-cover" />;
const tab = " (se abre en una pestaña nueva)";
const focus = "focus-visible:outline-2 focus-visible:outline-web-focus";

const actions = {
  TikTok: <>
    <span className="relative mb-1">{avatar}<Plus size={14} strokeWidth={3} className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#fe2c55] p-0.5" /></span>
    <Heart fill="currentColor" /><MessageCircleMore fill="white" stroke="black" strokeWidth={1} />
    <Bookmark fill="currentColor" /><Forward fill="currentColor" /><Disc3 className="rounded-full bg-black p-1" />
  </>,
  YouTube: <>
    <ThumbsUp fill="currentColor" /><ThumbsDown fill="currentColor" />
    <MessageSquare fill="currentColor" /><Forward fill="currentColor" /><Repeat2 />
    <Music2 className="rounded-sm border-2 p-0.5" />
  </>,
};

export function SocialPost({ provider, source, title, children }: {
  provider: Network; source: string; title: string; children: ReactNode;
}) {
  const path = new URL(source).pathname;
  const profile = homeCopy.footer.social.find(([, name]) => name === provider)?.[2];
  const handle = provider === "TikTok" ? path.match(/^\/@([\w.-]+)\//)?.[1]
    : provider === "Facebook" ? path.match(/^\/([\w.-]+)\/videos\//)?.[1] : null;
  const fallback = profile && new URL(profile).pathname.match(/^\/@?([\w.-]+)\/?$/)?.[1];
  const account = handle && !/^\d+$/.test(handle) ? handle : fallback;
  const external = { href: source, target: "_blank", rel: "noopener noreferrer" };
  const instagram = provider === "Instagram";
  if (instagram || provider === "Facebook") {
    const label = instagram ? "Ver más en Instagram" : "Ver en Facebook";
    return <div className={`absolute inset-0 grid grid-rows-[auto_1fr_auto] overflow-hidden border border-black/15 bg-white text-left text-sm text-black
      ${instagram ? "rounded-sm font-[Arial,sans-serif]" : "rounded-xl font-['Segoe_UI',sans-serif]"}`}>
      <div className="px-3">
        <div className={`flex items-center gap-2 ${instagram ? "h-12" : "h-14 [&>span]:size-9"}`}>
          {avatar}
          <div className="min-w-0 grow">
            <div className="truncate font-bold">{account}</div>
            {instagram ? <div className="text-xs">Audio original</div> : <Globe aria-hidden="true" size={13} className="mt-0.5 text-black/65" />}
          </div>
          {instagram ? <a {...external} href={profile} aria-label={`Ver perfil${tab}`}
            className={`flex min-h-11 items-center focus-visible:-outline-offset-2 ${focus}`}>
            <span className="rounded-sm bg-[#4055db] px-3 py-1 text-xs font-bold text-white hover:brightness-90">Ver perfil</span>
          </a> : <Ellipsis aria-hidden="true" className="text-black/65" />}
        </div>
        {!instagram && title && <p className="mb-3 line-clamp-2 wrap-anywhere">{title}</p>}
      </div>
      {children}
      <div className="px-3">
        <a {...external} aria-label={label + tab}
          className={`flex min-h-11 items-center border-b border-black/15 text-[13px] font-semibold hover:underline focus-visible:-outline-offset-2 ${focus}
          ${instagram ? "text-[#4055db]" : "text-[#0861ce]"}`}>{label}</a>
        {instagram ? <>
          <div aria-hidden="true" className="pointer-events-none flex h-9 items-center gap-3 [&>svg]:size-5 [&>svg]:stroke-[1.6]">
            <Heart /><MessageCircle className="-scale-x-100" /><Send /><Bookmark className="ml-auto" />
          </div>
          {title && <p className="mb-2 line-clamp-2 text-[13px] leading-4 font-semibold wrap-anywhere">{title}</p>}
          <div aria-hidden="true" className="pointer-events-none -mx-3 flex h-9 items-center justify-between border-t border-black/15 px-3 text-xs text-black/65 [&>svg]:size-5 [&>svg]:text-black">Añade un comentario…<SocialIcon name="instagram" /></div>
        </> : <div aria-hidden="true" className="pointer-events-none flex h-11 items-center justify-between text-xs font-semibold text-black/65 [&>span]:flex [&>span]:items-center [&>span]:gap-1 [&_svg]:size-4">
          <span><ThumbsUp />Me gusta</span><span><MessageCircle />Comentar</span><span><Forward />Compartir</span>
        </div>}
      </div>
    </div>;
  }
  const tiktok = provider === "TikTok";
  const youtube = provider === "YouTube";
  return <>
    <a {...external} aria-label={`Ver en ${provider}${tab}`}
      className={`absolute top-1 left-2 z-10 flex min-h-11 min-w-11 items-center gap-1.5 rounded px-2 text-lg leading-none font-bold tracking-tight text-white drop-shadow-md hover:underline focus-visible:outline-2 focus-visible:outline-white [&>svg]:size-5
        ${tiktok ? "[&>svg]:[filter:drop-shadow(-1px_0_#25f4ee)_drop-shadow(1px_1px_#fe2c55)]" : ""}
        ${youtube ? "font-[Roboto,Arial,sans-serif] tracking-[-0.04em]" : ""}`}>
      {youtube && path.startsWith("/shorts/") ? <>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="#ff0033"><path d="M13.5 1.5a5 5 0 0 1 5 8.6l-2.4 1.4a5 5 0 0 1 2.4 9l-8 4a5 5 0 0 1-5-8.6l2.4-1.4a5 5 0 0 1-2.4-9z" transform="scale(.94)" /><path fill="white" d="M9 8.5v7l6-3.5z" /></svg>
        Shorts
      </> : <>{tiktok && <SocialIcon name="tiktok" />}{youtube && <SocialIcon name="youtube" />}{provider}</>}
    </a>
    {children}
    {provider !== "Vimeo" && <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none bg-linear-to-t from-black/85 via-transparent to-black/50 text-left text-white">
      {youtube && <EllipsisVertical className="absolute top-4 right-4 size-5 drop-shadow-md" />}
      <div className={`absolute right-3 bottom-4 flex flex-col items-center gap-4 drop-shadow-[0_1px_2px_rgb(0_0_0/0.8)]
        ${youtube ? "[&>svg]:size-5" : "[&>svg]:size-6"}`}>
        {actions[provider]}
      </div>
      <div className={`absolute right-14 bottom-4 left-4 grid gap-2 text-sm leading-snug wrap-anywhere drop-shadow-sm
        ${youtube ? "font-[Roboto,Arial,sans-serif]" : "font-sans"}`}>
        <div className={`flex items-center gap-2 font-bold ${tiktok ? "text-base" : ""}`}>
          {!tiktok && avatar}<span className="truncate">{account ? `@${account}` : "Megatravel Perú"}</span>
        </div>
        <span className={`line-clamp-3 ${youtube ? "font-semibold" : ""}`}>{title}</span>
      </div>
    </div>}
  </>;
}
