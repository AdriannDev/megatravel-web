import Link from "next/link";
import React, { type ReactNode } from "react";
import { whatsappQuoteUrl } from "../../lib/content/format";
import type { AgencyContact } from "../programs/program-detail";

const container = "mx-auto w-full max-w-7xl px-4";
const link = "inline-flex min-h-11 min-w-11 items-center rounded text-web-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

export function PublicShell({ children, contact, legalNotice }: {
  children: ReactNode;
  contact?: AgencyContact | null;
  legalNotice?: string | null;
}) {
  const email = contact?.email?.trim();
  const phone = contact?.phone?.trim().replace(/[\s().-]/g, "");
  const whatsapp = contact?.whatsapp?.trim().replace(/[\s().-]/g, "");
  const channels = [
    ["Correo", email && /^[^\s@?&#/:\\%]+@[^\s@?&#/:\\%]+$/.test(email) && `mailto:${encodeURIComponent(email).replace("%40", "@")}`],
    ["Teléfono", phone && /^\+?\d+$/.test(phone) && `tel:${phone}`],
    ["WhatsApp", whatsapp && /^\+?\d+$/.test(whatsapp) && whatsappQuoteUrl(whatsapp, "Hola, quiero contactar con un asesor de Megatravel.")],
  ] as const;

  return (
    <div className="flex min-h-screen min-w-0 flex-col bg-web-surface font-sans text-web-ink wrap-anywhere">
      <header className="border-b border-web-border">
        <div className={`${container} flex flex-wrap items-center justify-between gap-x-4 py-2`}>
          <Link href="/" className={`${link} text-xl font-semibold`}>Megatravel</Link>
          <nav aria-label="Navegación principal"><Link href="/" className={link}>Catálogo</Link></nav>
        </div>
      </header>
      <main className={`${container} min-w-0 flex-1 py-4`}>{children}</main>
      <footer className="border-t border-web-border">
        <div className={`${container} grid gap-4 py-4`}>
          {channels.some(([, href]) => href) && <section aria-labelledby="footer-contact">
            <h2 id="footer-contact" className="text-xl font-semibold">Contacto comercial</h2>
            <ul className="flex flex-wrap gap-x-4">{channels.map(([label, href]) => href && (
              <li key={label}><a href={href} className={link}>{label}</a></li>
            ))}</ul>
          </section>}
          {legalNotice?.trim() && <p className="text-sm text-web-muted">{legalNotice}</p>}
        </div>
      </footer>
    </div>
  );
}
