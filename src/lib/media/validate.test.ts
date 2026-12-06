import { describe, expect, it } from "vitest";
import {
  isFolderObjectKey, isPublicIp, isSafeObjectKey, MAX_REDIRECTS, nextRedirectUrl, parseMegaBlogUrl,
  safeFetchUrl, safeLinkUrl, sniffImage, sniffVideo,
} from "./validate";

const bytes = (...parts: (string | number[])[]) =>
  Uint8Array.from(parts.flatMap((part) => (typeof part === "string" ? [...part].map((c) => c.charCodeAt(0)) : part)));
const ftyp = (brand: string, ...compatible: string[]) =>
  bytes([0, 0, 0, 16 + 4 * compatible.length], "ftyp", brand, [0, 0, 2, 0], ...compatible);
/** EBML header (EBMLVersion, ReadVersion, MaxIDLength, MaxSizeLength, DocType, DocTypeVersion, DocTypeReadVersion). */
const ebml = (docType: string) => {
  const body = bytes([0x42, 0x86, 0x81, 1, 0x42, 0xf7, 0x81, 1, 0x42, 0xf2, 0x81, 4, 0x42, 0xf3, 0x81, 8],
    [0x42, 0x82, 0x80 | docType.length], docType, [0x42, 0x87, 0x81, 4, 0x42, 0x85, 0x81, 2]);
  return bytes([0x1a, 0x45, 0xdf, 0xa3, 0x80 | body.length], [...body], [0x18, 0x53, 0x80, 0x67]);
};

describe("magic bytes", () => {
  it("detects real images", () => {
    expect(sniffImage(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImage(bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffImage(bytes("RIFF", [1, 2, 3, 4], "WEBPVP8 "))).toBe("image/webp");
    expect(sniffImage(ftyp("avif"))).toBe("image/avif");
    expect(sniffImage(ftyp("avis"))).toBe("image/avif");
  });

  it("rejects SVG, spoofed, truncated and video data as images", () => {
    expect(sniffImage(bytes('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)">'))).toBeNull();
    expect(sniffImage(bytes('<?xml version="1.0"?><svg/>'))).toBeNull();
    expect(sniffImage(bytes("GIF89a"))).toBeNull();
    expect(sniffImage(bytes("RIFF", [1, 2, 3, 4], "AVI "))).toBeNull();
    expect(sniffImage(bytes([0x89], "PN"))).toBeNull();
    expect(sniffImage(ftyp("isom"))).toBeNull();
    expect(sniffImage(new Uint8Array())).toBeNull();
  });

  it("detects MP4 and WebM, never images", () => {
    expect(sniffVideo(ftyp("isom"))).toBe("video/mp4");
    expect(sniffVideo(ftyp("mp42", "mp42", "isom"))).toBe("video/mp4");
    expect(sniffVideo(ftyp("M4V ", "M4V ", "M4A ", "mp42", "isom"))).toBe("video/mp4");
    expect(sniffVideo(ebml("webm"))).toBe("video/webm");
    expect(sniffVideo(ftyp("avif"))).toBeNull();
    expect(sniffVideo(ftyp("avif", "avif", "mif1", "miaf", "isom"))).toBeNull();
    expect(sniffVideo(bytes([0xff, 0xd8, 0xff]))).toBeNull();
    expect(sniffVideo(bytes("ftyp"))).toBeNull();
  });

  it("rejects Matroska as WebM and QuickTime or other ISO BMFF as MP4 (R3)", () => {
    expect(sniffVideo(ebml("matroska"))).toBeNull();
    expect(sniffVideo(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f]))).toBeNull();
    expect(sniffVideo(ebml("webm").subarray(0, 24))).toBeNull();
    expect(sniffVideo(ftyp("qt  ", "qt  "))).toBeNull();
    expect(sniffVideo(ftyp("qt  ", "qt  ", "isom"))).toBeNull();
    expect(sniffVideo(ftyp("3gp4", "3gp4"))).toBeNull();
    expect(sniffVideo(ftyp("crx ", "crx "))).toBeNull();
  });
});

describe("object keys", () => {
  const uuid = "550e8400-e29b-41d4-a716-446655440000";
  it("accepts relative normalised keys only", () => {
    expect(isSafeObjectKey(`develop/programas/${uuid}.webp`)).toBe(true);
    expect(isSafeObjectKey("develop/mega-blog/0a1b2c3d4e5f.webp")).toBe(true);
    for (const key of ["", "a.webp", "/develop/x.webp", "develop//x.webp", "develop/../x.webp", "develop/..",
      "develop\\x.webp", "https://evil.example/x.webp", "develop/x y.webp", "Develop/X.webp", "develop/x.webp/"]) {
      expect(isSafeObjectKey(key), key).toBe(false);
    }
  });

  it("binds a library key to its env, folder and UUID file", () => {
    expect(isFolderObjectKey(`develop/banners/${uuid}.mp4`, "develop", "banners")).toBe(true);
    expect(isFolderObjectKey(`develop/banners/${uuid}.mp4`, "production", "banners")).toBe(false);
    expect(isFolderObjectKey(`develop/programas/${uuid}.mp4`, "develop", "banners")).toBe(false);
    expect(isFolderObjectKey(`develop/banners/${uuid}.svg`, "develop", "banners")).toBe(false);
    expect(isFolderObjectKey(`develop/banners/x/${uuid}.webp`, "develop", "banners")).toBe(false);
  });
});

describe("safeLinkUrl", () => {
  it("accepts https and site-relative paths", () => {
    expect(safeLinkUrl("https://www.megatravel.pe/promo")).toBe("https://www.megatravel.pe/promo");
    expect(safeLinkUrl("/programas/123")).toBe("/programas/123");
  });

  it("rejects script, protocol-relative, http and credentials (XSS)", () => {
    for (const value of ["javascript:alert(1)", " javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<script>",
      "//evil.example", "/\\evil.example", "/\tevil", "http://www.megatravel.pe", "https://user:pw@evil.example", "", null]) {
      expect(safeLinkUrl(value), String(value)).toBeNull();
    }
  });
});

describe("anti-SSRF", () => {
  it("allows public addresses only", () => {
    for (const ip of ["8.8.8.8", "104.18.2.3", "2606:4700::1111", "[2a00:1450:4001::200e]"]) expect(isPublicIp(ip), ip).toBe(true);
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1",
      "0.0.0.0", "224.0.0.1", "255.255.255.255", "198.18.0.1", "::", "::1", "[::1]", "fe80::1", "fe80::1%eth0", "fc00::1",
      "fd12::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:a9fe:a9fe", "64:ff9b::a9fe:a9fe", "2002:7f00:1::",
      "2001:db8::1", "localhost", "not-an-ip"]) {
      expect(isPublicIp(ip), ip).toBe(false);
    }
  });

  it("closes IPv6 to global unicast minus the IANA special-purpose blocks (R6)", () => {
    for (const ip of ["2001:4860:4860::8888", "2a03:2880:f12f::1", "2001:200::1", "2600::1", "2c0f:f248::1", "64:ff9b::808:808"]) {
      expect(isPublicIp(ip), ip).toBe(true);
    }
    for (const ip of ["3fff::1", "3fff:fff:ffff::1", "2001:2::1", "2001:2:0:ffff::1", "2001::1", "2001:1::1", "2001:3::1",
      "2001:10::1", "2001:20::1", "2001:1ff::1", "64:ff9b:1::1", "100::1", "100:0:0:1::1", "5f00::1", "4000::1", "e000::1",
      "::2", "::808:808", "fec0::1"]) {
      expect(isPublicIp(ip), ip).toBe(false);
    }
  });

  it("accepts only IANA-allocated RIR blocks of 2000::/3 (R6)", () => {
    for (const ip of ["2001:1bff::1", "2003:3fff::1", "241f::1", "2610:1ff::1", "263f::1", "2a1f::1", "2c0f::1"]) {
      expect(isPublicIp(ip), ip).toBe(true);
    }
    for (const ip of ["3ffe::1", "3000::1", "2d00::1", "3fff:1000::1", "2e00::1", "2004::1", "2001:1000::1", "2001:6000::1",
      "2001:c000::1", "2003:4000::1", "2420::1", "2610:200::1", "2a20::1", "2c10::1", "2001:4e00::1"]) {
      expect(isPublicIp(ip), ip).toBe(false);
    }
  });

  it("validates fetch targets", () => {
    expect(safeFetchUrl("https://tr2storage.blob.core.windows.net/headerimages/a.png")?.href).toBeDefined();
    for (const url of ["http://www.megatravel.pe/", "https://127.0.0.1/", "https://2130706433/", "https://0x7f.1/",
      "https://169.254.169.254/latest/meta-data/", "https://[::1]/", "https://[::ffff:127.0.0.1]/", "https://localhost/",
      "https://a.localhost/", "https://www.megatravel.pe:8443/", "https://u:p@www.megatravel.pe/", "file:///etc/passwd",
      "gopher://x/", "not a url"]) {
      expect(safeFetchUrl(url), url).toBeNull();
    }
  });

  it("fixes MEGA_BLOG_URL to https://www.megatravel.pe", () => {
    expect(parseMegaBlogUrl("https://www.megatravel.pe/es/blog")?.href).toBe("https://www.megatravel.pe/es/blog");
    expect(parseMegaBlogUrl("https://WWW.MEGATRAVEL.PE/es/blog")?.hostname).toBe("www.megatravel.pe");
    for (const url of [undefined, "", "http://www.megatravel.pe/es/blog", "https://megatravel.pe/es/blog",
      "https://www.megatravel.pe.evil.example/es/blog", "https://evil.example/?www.megatravel.pe", "https://www.megatravel.pe:443x/",
      "https://www.megatravel.pe:444/es/blog", "https://user@www.megatravel.pe/es/blog", "https://www.megatravel.pe./es/blog"]) {
      expect(parseMegaBlogUrl(url), String(url)).toBeNull();
    }
  });

  it("revalidates every manual redirect and stops after 3 hops", () => {
    const current = new URL("https://www.megatravel.pe/es/blog");
    const host = "www.megatravel.pe";
    expect(nextRedirectUrl(current, "/es/blog/", 1, host)?.href).toBe("https://www.megatravel.pe/es/blog/");
    expect(nextRedirectUrl(current, "/es/blog/", MAX_REDIRECTS, host)).not.toBeNull();
    expect(nextRedirectUrl(current, "/es/blog/", MAX_REDIRECTS + 1, host)).toBeNull();
    for (const location of [null, "", "http://www.megatravel.pe/", "https://127.0.0.1/", "https://169.254.169.254/latest",
      "//169.254.169.254/", "https://evil.example/", "https://[::1]/"]) {
      expect(nextRedirectUrl(current, location, 1, host), String(location)).toBeNull();
    }
    expect(nextRedirectUrl(new URL("https://cdn.example/a.png"), "https://10.0.0.5/a.png", 1)).toBeNull();
    expect(nextRedirectUrl(new URL("https://cdn.example/a.png"), "https://cdn2.example/a.png", 1)?.host).toBe("cdn2.example");
  });
});
