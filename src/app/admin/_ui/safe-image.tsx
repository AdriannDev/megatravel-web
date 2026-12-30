"use client";

/**
 * SafeImage — image of a card, banner or tour with a text placeholder when it is missing or fails (prototype `SafeImage`).
 *
 * Props:
 * - `src?` (string): image URL; without it, or if it fails to load, the placeholder is shown.
 * - `alt` (string): alternative text; also the `aria-label` of the placeholder (`role=img`). An empty `alt` marks the image
 *   as decorative: the placeholder is then hidden from assistive technology instead of exposing an unlabelled `img`.
 * - `className?` (string): size and fit, shared by the image and the placeholder, e.g. "aspect-video w-full object-cover".
 * - `fallbackLabel?` (string): visible text of the placeholder; `alt` by default.
 *
 * A new `src` is tried again even if the previous one failed.
 */
import { ImageIcon } from "lucide-react";
import { useState } from "react";

type SafeImageProps = { src?: string; alt: string; className?: string; fallbackLabel?: string };

export function SafeImage({ src, alt, className = "", fallbackLabel }: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string>();

  if (!src || src === failedSrc) {
    return (
      <div {...alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true }}
        className={`flex flex-col items-center justify-center gap-1 bg-linear-to-br from-mt-blue-dark to-mt-blue p-2 text-white select-none ${className}`}>
        <ImageIcon className="size-6 opacity-80" aria-hidden="true" />
        <span aria-hidden="true" className="line-clamp-2 text-center text-xs font-medium">{fallbackLabel ?? alt}</span>
      </div>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element -- CMS media URLs of any size and origin, as in the prototype
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailedSrc(src)} />;
}
