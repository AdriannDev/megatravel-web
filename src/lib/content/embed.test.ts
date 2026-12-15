import { describe, expect, test } from "vitest";
import { embedProvider, resolveEmbedUrl, visualResource } from "./embed";

describe("visualResource (spec 004 R7, R14)", () => {
  test.each([
    ["https://www.youtube.com/watch?v=abc_1-2", "Video", "https://www.youtube-nocookie.com/embed/abc_1-2", "YouTube"],
    ["https://youtu.be/abc", "Video", "https://www.youtube-nocookie.com/embed/abc", "YouTube"],
    ["https://www.youtube.com/shorts/abc", "Video", "https://www.youtube-nocookie.com/embed/abc", "YouTube"],
    ["https://vimeo.com/123456", "Video", "https://player.vimeo.com/video/123456", "Vimeo"],
    ["https://player.vimeo.com/video/123456", "Video", "https://player.vimeo.com/video/123456", "Vimeo"],
    ["https://www.instagram.com/p/Cx_1/", "Red social", "https://www.instagram.com/p/Cx_1/embed/", "Instagram"],
    ["https://www.tiktok.com/@agencia/video/7301", "Red social", "https://www.tiktok.com/player/v1/7301", "TikTok"],
    ["https://www.facebook.com/agencia/videos/42", "Red social",
      "https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fagencia%2Fvideos%2F42", "Facebook"],
    ["https://cdn.example.com/viajes/Cusco.MP4", "Video", "https://cdn.example.com/viajes/Cusco.MP4", "Video MP4"],
  ])("%s → %s", (url, mode, preview, provider) => {
    const resource = visualResource(url);
    expect(resource).toMatchObject({ mode, preview });
    expect(resource && embedProvider(resource)).toBe(provider);
  });

  test("flags MP4 so it renders as <video> even on a provider host", () => {
    const resource = visualResource("https://www.instagram.com/viaje.mp4");
    expect(resource).toEqual({ mode: "Video", preview: "https://www.instagram.com/viaje.mp4", mp4: true });
    expect(resource && embedProvider(resource)).toBe("Video MP4");
  });

  test("gives MP4 precedence over the Facebook post plugin", () => {
    const resource = visualResource("https://www.facebook.com/media/viaje.mp4");
    expect(resource).toEqual({ mode: "Video", preview: "https://www.facebook.com/media/viaje.mp4", mp4: true });
    expect(resource && embedProvider(resource)).toBe("Video MP4");
  });

  test.each([
    ["https://www.youtube.com/embed/abc", "https://www.youtube-nocookie.com/embed/abc"],
    ["https://www.youtube.com/live/abc", "https://www.youtube-nocookie.com/embed/abc"],
    ["https://www.youtube-nocookie.com/embed/abc", "https://www.youtube-nocookie.com/embed/abc"],
    ["https://vimeo.com/123456/", "https://player.vimeo.com/video/123456"],
  ])("accepts the provider route %s", (url, preview) => {
    expect(visualResource(url)).toEqual({ mode: "Video", preview });
  });

  test.each([
    "http://youtu.be/abc",
    "javascript:alert(1)",
    "data:video/mp4;base64,AAAA",
    "https://user:pass@youtu.be/abc",
    "https://youtu.be:8443/abc",
    "https://youtu.be.evil.test/abc",
    "https://youtu.be/<script>",
    "https://www.youtube.com/watch",
    "https://vimeo.com/abc",
    "https://www.youtube.com/channel/UCsample",
    "https://www.youtube.com/user/abc",
    "https://www.youtube.com/shorts/abc/extra",
    "https://youtu.be/abc/extra",
    "https://player.vimeo.com/other/123456",
    "https://vimeo.com/123456/extra",
    "https://www.instagram.com/agencia/",
    "https://www.tiktok.com/@agencia/photo/7301",
    "https://www.facebook.com/",
    "https://example.com/video.mp4.html",
    "no es una url",
    "",
  ])("rejects %j", (url) => {
    expect(visualResource(url)).toBeUndefined();
  });
});

describe("resolveEmbedUrl (spec 021 R2)", () => {
  test.each([
    ["https://www.youtube.com/watch?v=abc_1-2&t=45&autoplay=1", "https://www.youtube-nocookie.com/embed/abc_1-2", "YouTube", "16 / 9"],
    ["https://youtu.be/abc?si=tracking", "https://www.youtube-nocookie.com/embed/abc", "YouTube", "16 / 9"],
    ["https://www.youtube.com/shorts/abc?feature=share", "https://www.youtube-nocookie.com/embed/abc", "YouTube", "9 / 16"],
    ["https://www.instagram.com/reel/Cx_2/?igsh=tracking", "https://www.instagram.com/reel/Cx_2/embed/", "Instagram", "9 / 16"],
    ["https://www.instagram.com/p/Cx_1/", "https://www.instagram.com/p/Cx_1/embed/", "Instagram", "9 / 16"],
    ["https://www.tiktok.com/@agencia/video/7301?_t=tracking", "https://www.tiktok.com/player/v1/7301", "TikTok", "9 / 16"],
    ["https://www.facebook.com/reel/42?mibextid=tracking", "https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Freel%2F42", "Facebook", "9 / 16"],
    ["https://m.facebook.com/watch/?v=42&ref=sharing", "https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fwatch%2F%3Fv%3D42", "Facebook", "16 / 9"],
    ["https://vimeo.com/123456/ab12cd34ef?share=copy", "https://player.vimeo.com/video/123456?h=ab12cd34ef", "Vimeo", "16 / 9"],
    ["https://player.vimeo.com/video/123456?h=ab12cd34ef&autoplay=1", "https://player.vimeo.com/video/123456?h=ab12cd34ef", "Vimeo", "16 / 9"],
  ])("resolves %s to a provider player without autoplay", (url, preview, provider, aspectRatio) => {
    expect(resolveEmbedUrl(url)).toMatchObject({
      provider, preview, aspectRatio, sandbox: expect.stringContaining("allow-scripts"), allow: expect.stringContaining("fullscreen"),
    });
  });

  test.each([
    "https://vm.tiktok.com/Z123/", "https://vt.tiktok.com/Z456/", "https://www.tiktok.com/t/Z123/",
    "https://fb.watch/Abc/", "https://www.facebook.com/share/r/Abc/",
  ])("asks for the full link for %s", (url) => {
    expect(resolveEmbedUrl(url)).toEqual({ error: "full_link_required" });
  });

  test.each([
    '<iframe src="https://youtu.be/abc"></iframe>', "https://cdn.example.com/direct.mp4",
    "https://www.m.youtube.com/watch?v=abc", "https://facebook.com.evil.test/reel/42",
    "https://studio.youtube.com/watch?v=abc", "https://www.instagram.com:443/p/Cx_1/",
    "https://@www.instagram.com/p/Cx_1/", "https://www.instagram.com/p/Cx_1/extra",
    "https://www.tiktok.com/foo/v1/7301", "https://www.tiktok.com/@agencia/video/7301/extra",
    "https://www.facebook.com/agencia/posts/42", "https://www.facebook.com/plugins/video.php?href=https://example.com/page",
    "https://player.vimeo.com/video/123456?h=a%26b", "https://player.vimeo.com/video/123456?h=abc&h=def",
  ])("rejects %s in link mode", (url) => {
    expect(resolveEmbedUrl(url)).toEqual({ error: "invalid_embed_url" });
  });
});
