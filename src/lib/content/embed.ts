// Shared by the editor and the public facade. Resolving a URL never contacts a provider.
export type VisualResource = { mode: "Red social" | "Video"; preview: string; mp4?: true };
export type EmbedProvider = "Instagram" | "TikTok" | "Facebook" | "YouTube" | "Vimeo" | "Video MP4";
type EmbedUrlError = { error: "invalid_embed_url" | "full_link_required" };
type SocialProvider = Exclude<EmbedProvider, "Video MP4">;

type EmbedPlayer = Omit<VisualResource, "mp4"> & {
  provider: SocialProvider;
  sandbox: string;
  allow: string;
  aspectRatio: "16 / 9" | "9 / 16";
  referrerPolicy: "strict-origin-when-cross-origin";
};

const playerOptions = {
  YouTube: { mode: "Video", allow: "encrypted-media; fullscreen; picture-in-picture" },
  Vimeo: { mode: "Video", allow: "fullscreen; picture-in-picture" },
  Instagram: { mode: "Red social", allow: "encrypted-media; fullscreen" },
  TikTok: { mode: "Red social", allow: "fullscreen" },
  Facebook: { mode: "Red social", allow: "encrypted-media; fullscreen; picture-in-picture" },
} as const;

const safeId = /^[\w-]+$/;
const number = /^\d+$/;
const invalid: EmbedUrlError = { error: "invalid_embed_url" };
const fullLink: EmbedUrlError = { error: "full_link_required" };

function httpsUrl(value: string): URL | null {
  const input = value.trim();
  // Check the authority before URL parsing removes a default port or empty credentials.
  if (!/^https:\/\/[a-z\d.-]+(?:[/?#]|$)/i.test(input) || /[\s<>\\]/.test(input)) return null;
  try { return new URL(input); } catch { return null; }
}

function player(provider: SocialProvider, preview: string, vertical = false): EmbedPlayer {
  return {
    provider, preview, ...playerOptions[provider], aspectRatio: vertical ? "9 / 16" : "16 / 9",
    sandbox: "allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox",
    referrerPolicy: "strict-origin-when-cross-origin",
  };
}

function youtube(url: URL) {
  const path = url.pathname;
  const video = url.hostname === "youtu.be" ? /^\/([\w-]+)\/?$/.exec(path)?.[1]
    : /^\/watch\/?$/.test(path) ? url.searchParams.get("v")
    : /^\/(?:shorts|embed|live)\/([\w-]+)\/?$/.exec(path)?.[1];
  return video && safeId.test(video) ? player("YouTube", `https://www.youtube-nocookie.com/embed/${video}`, path.startsWith("/shorts/")) : invalid;
}

function vimeo(url: URL) {
  const direct = url.hostname === "player.vimeo.com";
  const match = (direct ? /^\/video\/(\d+)\/?$/ : /^\/(\d+)(?:\/([a-z\d]+))?\/?$/i).exec(url.pathname);
  const hashes = direct ? url.searchParams.getAll("h") : [];
  const hash = match?.[2] ?? hashes[0];
  if (!match || hashes.length > 1 || (hash !== undefined && !/^[a-f\d]{10}$/i.test(hash))) return invalid;
  return player("Vimeo", `https://player.vimeo.com/video/${match[1]}${hash ? `?h=${hash}` : ""}`);
}

function facebook(url: URL) {
  const path = url.pathname;
  if (/^\/share\//.test(path)) return fullLink;
  const reel = /^\/reel\/\d+\/?$/.test(path);
  const video = /^\/(?:[\w.-]+\/)?videos\/\d+\/?$/.test(path);
  const watch = /^\/(?:watch\/?|video\.php)$/.test(path) && number.test(url.searchParams.get("v") ?? "");
  if (!reel && !video && !watch) return invalid;
  const href = `https://www.facebook.com${path}${watch ? `?v=${url.searchParams.get("v")}` : ""}`;
  return player("Facebook", `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}`, reel);
}

/** Resolves only supported social URLs. Uploaded MP4 files use the media library. */
export function resolveEmbedUrl(value: string): EmbedPlayer | EmbedUrlError {
  const url = httpsUrl(value);
  if (!url) return invalid;
  const { hostname, pathname } = url;
  switch (hostname) {
    case "youtube.com": case "www.youtube.com": case "m.youtube.com": case "youtu.be":
    case "youtube-nocookie.com": case "www.youtube-nocookie.com":
      return youtube(url);
    case "vimeo.com": case "www.vimeo.com": case "player.vimeo.com":
      return vimeo(url);
    case "instagram.com": case "www.instagram.com": {
      const match = /^\/(p|reel|tv)\/([\w-]+)(?:\/embed)?\/?$/.exec(pathname);
      return match ? player("Instagram", `https://www.instagram.com/${match[1]}/${match[2]}/embed/`, true) : invalid;
    }
    case "tiktok.com": case "www.tiktok.com": {
      if (/^\/t\//.test(pathname)) return fullLink;
      const video = /^\/(?:@[\w.-]+\/video|player\/v1)\/(\d+)\/?$/.exec(pathname)?.[1];
      return video ? player("TikTok", `https://www.tiktok.com/player/v1/${video}`, true) : invalid;
    }
    case "facebook.com": case "www.facebook.com": case "m.facebook.com":
      return facebook(url);
    case "vm.tiktok.com": case "vt.tiktok.com": case "fb.watch":
      return fullLink;
    default:
      return invalid;
  }
}

/** Legacy facade and media library adapter. Direct HTTPS MP4 links still play natively. */
export function visualResource(value: string): VisualResource | undefined {
  const url = httpsUrl(value);
  if (!url) return;
  if (url.pathname.toLowerCase().endsWith(".mp4")) return { mode: "Video", preview: url.href, mp4: true };
  const result = resolveEmbedUrl(value);
  if (!("error" in result)) return { mode: result.mode, preview: result.preview };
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
