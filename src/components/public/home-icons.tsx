import React from "react";

const icons = {
  // The navigation and carousel paths follow the Lucide icons used by the prototype.
  plane: <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />,
  arrowUpRight: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  headphones: <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />,
  moveHorizontal: <><path d="m18 8 4 4-4 4" /><path d="M2 12h20" /><path d="m6 8-4 4 4 4" /></>,
  trip: <>
    <path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2" />
    <path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14" />
    <path d="M10 20h4" />
    <circle cx="16" cy="20" r="2" />
    <circle cx="8" cy="20" r="2" />
  </>,
  pause: <><rect x="14" y="4" width="4" height="16" rx="1" /><rect x="6" y="4" width="4" height="16" rx="1" /></>,
  play: <polygon points="6 3 20 12 6 21 6 3" />,
  support: <path d="M3 13v-1a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-4M3 13h4v5H5a2 2 0 0 1-2-2zm18 0h-4v5h2a2 2 0 0 0 2-2z" />,
  whatsapp: <path d="M20.8 11.8a8.8 8.8 0 0 1-13 7.7L3 21l1.2-4.6a8.8 8.8 0 1 1 16.6-4.6zM8.5 8.2c-.9 1.1.3 4 2.1 5.6 1.6 1.5 4.4 2.5 5.2 1.2l.5-1.1-2.5-1.2-.8 1c-1.3-.5-2.3-1.4-2.9-2.7l.8-.8-1-2.4z" />,
  instagram: <path d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zm8 9a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm1.5-5.5h.01" />,
  youtube: <path d="M3 8c0-2 1-3 3-3h12c2 0 3 1 3 3v8c0 2-1 3-3 3H6c-2 0-3-1-3-3zm7 1 5 3-5 3z" />,
  facebook: <path d="M14 21v-8h3l.5-4H14V7c0-1 1-1 2-1h2V3h-3c-3 0-5 2-5 5v1H7v4h3v8" />,
  tiktok: <path d="M13 3v12a4 4 0 1 1-4-4m4-8c.5 3 2.5 5 6 5" />,
  linkedin: <path d="M5 10v10m0-15h.01M10 20V10m0 3a4 4 0 0 1 8 0v7" />,
};

export function HomeIcon({ name, className, strokeWidth = 1.8 }: {
  name: keyof typeof icons;
  className: string;
  strokeWidth?: number;
}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" className={className}>
    {icons[name]}
  </svg>;
}

export function Brand({ className }: { className: string }) {
  return <svg role="img" aria-label="Mega Travel" viewBox="0 0 180 42" fill="currentColor" className={className}>
    <path d="M0 32V10h7l8 10 8-10h7v22h-7V20l-8 10-8-10v12z" />
    <text x="39" y="29" fontSize="20" fontWeight="800">MEGA TRAVEL</text>
  </svg>;
}
