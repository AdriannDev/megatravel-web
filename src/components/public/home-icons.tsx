import React from "react";

const strokes = {
  clock: "M22 12a10 10 0 1 1-10-10M12 6v6l4 2M17 5h6m-3-3v6",
  growth: "M3 3v18h18M6 15l5-5 4 3 6-7m-5 0h5v5",
  video: "M3 5h18v14H3zM10 9l5 3-5 3z",
  training: "m2 9 10-5 10 5-10 5zm4 2v5c4 4 8 4 12 0v-5m4-2v7",
  plane: "M17 21l-2-8 4-4c2-2 3-4 2-5s-3 0-5 2l-4 4-8-2-2 2 7 3-3 3-3-.5-1.5 1.5L6 19l2 4 1.5-1.5L9 18l3-3 3 7z",
  support: "M3 13v-1a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-4M3 13h4v5H5a2 2 0 0 1-2-2zm18 0h-4v5h2a2 2 0 0 0 2-2z",
  whatsapp: "M20.8 11.8a8.8 8.8 0 0 1-13 7.7L3 21l1.2-4.6a8.8 8.8 0 1 1 16.6-4.6zM8.5 8.2c-.9 1.1.3 4 2.1 5.6 1.6 1.5 4.4 2.5 5.2 1.2l.5-1.1-2.5-1.2-.8 1c-1.3-.5-2.3-1.4-2.9-2.7l.8-.8-1-2.4z",
  instagram: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zm8 9a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm1.5-5.5h.01",
  youtube: "M3 8c0-2 1-3 3-3h12c2 0 3 1 3 3v8c0 2-1 3-3 3H6c-2 0-3-1-3-3zm7 1 5 3-5 3z",
  facebook: "M14 21v-8h3l.5-4H14V7c0-1 1-1 2-1h2V3h-3c-3 0-5 2-5 5v1H7v4h3v8",
  tiktok: "M13 3v12a4 4 0 1 1-4-4m4-8c.5 3 2.5 5 6 5",
  linkedin: "M5 10v10m0-15h.01M10 20V10m0 3a4 4 0 0 1 8 0v7",
} as const;

export function HomeIcon({ name, className }: { name: keyof typeof strokes; className: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d={strokes[name]} />
  </svg>;
}

export function Brand({ className }: { className: string }) {
  // D5: use the inline mark until the official asset is supplied in public/megatravel-logo.svg or .png.
  return <svg role="img" aria-label="Mega Travel" viewBox="0 0 180 42" fill="currentColor" className={className}>
    <path d="M0 32V10h7l8 10 8-10h7v22h-7V20l-8 10-8-10v12z" />
    <text x="39" y="29" fontSize="20" fontWeight="800">MEGA TRAVEL</text>
  </svg>;
}
