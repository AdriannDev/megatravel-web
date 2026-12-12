// Spec 004 §6, R7 and R14: single parser for the visual resource (editor block 4 and public detail).
// Pure and importable from Client Components. Only https URLs without credentials or port are accepted.

export type VisualResource = { mode: "Red social" | "Video"; preview: string; mp4?: true };
export type EmbedProvider = "Instagram" | "TikTok" | "Facebook" | "YouTube" | "Vimeo" | "Video MP4";

const safeId = /^[\w-]+$/;

/** Normalizes a supported URL to its embeddable preview; `undefined` when it is unsafe or unsupported. */
export function visualResource(value: string): VisualResource | undefined {
  let url: URL;
  try { url = new URL(value); } catch { return; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return;
  // R7: a direct MP4 file always gets the native player, even on a provider host.
  if (url.pathname.toLowerCase().endsWith(".mp4")) return { mode: "Video", preview: url.href, mp4: true };
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname;
  const [first, second, third] = path.split("/").slice(1);
  if (["youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) {
    const video = host === "youtu.be" ? /^\/([\w-]+)\/?$/.exec(path)?.[1]
      : /^\/watch\/?$/.test(path) ? url.searchParams.get("v")
      : /^\/(?:shorts|embed|live)\/([\w-]+)\/?$/.exec(path)?.[1];
    if (video && safeId.test(video)) return { mode: "Video", preview: `https://www.youtube-nocookie.com/embed/${video}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const video = (host === "vimeo.com" ? /^\/(\d+)\/?$/ : /^\/video\/(\d+)\/?$/).exec(path)?.[1];
    if (video) return { mode: "Video", preview: `https://player.vimeo.com/video/${video}` };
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
}

const providers: [prefix: string, name: EmbedProvider][] = [
  ["https://www.youtube-nocookie.com/", "YouTube"],
  ["https://player.vimeo.com/", "Vimeo"],
  ["https://www.instagram.com/", "Instagram"],
  ["https://www.tiktok.com/", "TikTok"],
  ["https://www.facebook.com/", "Facebook"],
];

/** Readable provider name for the accessible facade (R7). */
export function embedProvider(resource: VisualResource): EmbedProvider {
  if (resource.mp4) return "Video MP4";
  return providers.find(([prefix]) => resource.preview.startsWith(prefix))?.[1] ?? "Video MP4";
}
