import {
  Bookmark, Disc3, Ellipsis, EllipsisVertical, Globe, Heart, MessageCircle, MessageCircleMore,
  MessageSquare, Music2, Plane, Plus, Repeat2, Send, Forward, ThumbsDown, ThumbsUp,
} from "lucide-react";
import type { EmbedProvider } from "../../lib/content/embed";
import { SocialIcon } from "../public/home-icons";

type Network = Exclude<EmbedProvider, "Vimeo" | "Video MP4">;

const avatar = <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white bg-home-blue">
  <Plane size={16} fill="white" />
</span>;

const actions = {
  TikTok: <>
    <span className="relative mb-1">{avatar}<Plus size={14} strokeWidth={3} className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#fe2c55] p-0.5" /></span>
    <Heart fill="currentColor" /><MessageCircleMore fill="white" stroke="black" strokeWidth={1} />
    <Bookmark fill="currentColor" /><Forward fill="currentColor" /><Disc3 className="rounded-full bg-black p-1" />
  </>,
  Instagram: <>
    <Heart /><MessageCircle className="-scale-x-100" /><Repeat2 /><Send /><Ellipsis />
    <Music2 className="rounded-md border-2 p-0.5" />
  </>,
  YouTube: <>
    <ThumbsUp fill="currentColor" /><ThumbsDown fill="currentColor" />
    <MessageSquare fill="currentColor" /><Forward fill="currentColor" /><Repeat2 />
    <Music2 className="rounded-sm border-2 p-0.5" />
  </>,
  Facebook: <>
    <ThumbsUp /><MessageCircle /><Forward /><Bookmark /><Ellipsis />
  </>,
};

export function SocialPost({ provider, source, title }: { provider: Network; source: string; title: string }) {
  const path = new URL(source).pathname;
  const handle = provider === "TikTok" ? path.match(/^\/(@[\w.-]+)\//)?.[1]
    : provider === "Facebook" ? path.match(/^\/([\w.-]+)\/videos\//)?.[1] : null;
  const account = handle && !/^\d+$/.test(handle) ? `@${handle.replace(/^@/, "")}` : "Megatravel Perú";
  const tiktok = provider === "TikTok";
  const youtube = provider === "YouTube";
  const instagram = provider === "Instagram";
  const facebook = provider === "Facebook";
  return <span aria-hidden="true" className="pointer-events-none absolute inset-0 select-none bg-linear-to-t from-black/85 via-transparent to-black/50 text-left text-white">
    <span className={`absolute inset-x-4 top-4 flex items-center gap-1.5 text-lg leading-none font-bold tracking-tight drop-shadow-md [&>svg]:size-5
      ${tiktok ? "[&>svg]:[filter:drop-shadow(-1px_0_#25f4ee)_drop-shadow(1px_1px_#fe2c55)]" : ""}
      ${youtube ? "font-[Roboto,Arial,sans-serif] tracking-[-0.04em]" : ""}`}>
      {youtube && path.startsWith("/shorts/") ? <>
        <svg viewBox="0 0 24 24" fill="#ff0033"><path d="M13.5 1.5a5 5 0 0 1 5 8.6l-2.4 1.4a5 5 0 0 1 2.4 9l-8 4a5 5 0 0 1-5-8.6l2.4-1.4a5 5 0 0 1-2.4-9z" transform="scale(.94)" /><path fill="white" d="M9 8.5v7l6-3.5z" /></svg>
        Shorts
      </> : <>
        {tiktok && <SocialIcon name="tiktok" />}{instagram && <SocialIcon name="instagram" />}
        {facebook && <SocialIcon name="facebook" />}{youtube && <SocialIcon name="youtube" />}
        {instagram || facebook ? "Reels" : provider}
      </>}
      {youtube && <EllipsisVertical className="ml-auto" />}
    </span>
    <span className={`absolute right-3 bottom-4 flex flex-col items-center gap-4 drop-shadow-[0_1px_2px_rgb(0_0_0/0.8)]
      ${youtube ? "[&>svg]:size-5" : tiktok ? "[&>svg]:size-6" : "[&>svg]:size-[22px]"}`}>
      {actions[provider]}
    </span>
    <span className={`absolute right-14 bottom-4 left-4 grid gap-2 text-sm leading-snug wrap-anywhere drop-shadow-sm
      ${youtube ? "font-[Roboto,Arial,sans-serif]" : facebook ? "font-['Segoe_UI',sans-serif]" : "font-sans"}`}>
      <span className={`flex items-center gap-2 font-bold ${tiktok ? "text-base" : ""}`}>
        {!tiktok && avatar}<span className="truncate">{account}</span>{facebook && <Globe size={13} />}
      </span>
      <span className={`line-clamp-3 ${youtube ? "font-semibold" : ""}`}>{title}</span>
    </span>
  </span>;
}
