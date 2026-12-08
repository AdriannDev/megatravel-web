import Image from "next/image";
import Link from "next/link";
import React, { type ReactNode } from "react";
import { whatsappQuoteUrl } from "../../lib/content/format";
import { homeCopy } from "../../lib/content/home-copy";
import type { AgencyContact } from "../programs/program-detail";
import { Brand, HomeIcon } from "./home-icons";
import { WhatsAppContact } from "./whatsapp-contact";

const container = "mx-auto w-full max-w-7xl px-4";
const link = "inline-flex min-h-11 min-w-11 items-center rounded text-web-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";
const homeWidth = "mx-auto w-[min(1320px,calc(100%-80px))] max-[1101px]:w-[calc(100%-48px)] max-[761px]:w-[calc(100%-36px)] max-[361px]:w-[calc(100%-28px)]";
const homeLink = "inline-flex min-h-11 min-w-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2";
const teamLink = `${homeLink} justify-center rounded-home-md border border-home-border px-3 text-sm font-semibold text-home-navy hover:bg-home-blue-soft focus-visible:outline-home-navy`;

export function PublicShell({ children, contact, legalNotice, variant = "default" }: {
  children: ReactNode;
  contact?: AgencyContact | null;
  legalNotice?: string | null;
  variant?: "default" | "home";
}) {
  const email = contact?.email?.trim();
  const phone = contact?.phone?.trim().replace(/[\s().-]/g, "");
  const whatsapp = contact?.whatsapp?.trim().replace(/[\s().-]/g, "");
  const channels = [
    ["Correo", email && /^[^\s@?&#/:\\%]+@[^\s@?&#/:\\%]+$/.test(email) && `mailto:${encodeURIComponent(email).replace("%40", "@")}`],
    ["Teléfono", phone && /^\+?\d+$/.test(phone) && `tel:${phone}`],
    ["WhatsApp", whatsapp && /^\+?\d+$/.test(whatsapp) && whatsappQuoteUrl(whatsapp, homeCopy.whatsapp.message)],
  ] as const;

  if (variant === "home") {
    const whatsappHref = whatsapp && /^\+?[1-9]\d{5,14}$/.test(whatsapp) ? channels[2][1] || null : null;
    const homeChannels = [[email, channels[0][1]], [contact?.phone?.trim(), channels[1][1]], [contact?.whatsapp?.trim(), whatsappHref]] as const;

    return (
      <div className="flex min-h-screen min-w-0 flex-col bg-home-surface font-home text-home-ink wrap-anywhere">
        <a href="#catalogo" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-home-md focus:bg-home-surface focus:p-3 focus:text-home-navy focus:outline-2">{homeCopy.skip}</a>
        <div className="bg-home-blue text-white">
          <div className={`${homeWidth} flex h-7 items-center justify-center gap-4 text-[8px] tracking-[0.035em] min-[761px]:h-[31px] min-[761px]:justify-between min-[761px]:text-[10px]`}>
            <span className="hidden items-center gap-2 min-[761px]:flex">
              <HomeIcon name="plane" className="size-3 shrink-0" strokeWidth={2} />
              {homeCopy.utility[0]}
            </span>
            <span>{homeCopy.utility[1]}</span>
          </div>
        </div>
        <header className="border-b border-home-border-subtle bg-home-surface text-home-navy">
          <div className={`${homeWidth} flex h-[75px] items-center justify-between gap-[15px] min-[761px]:h-[88px] min-[1101px]:gap-7`}>
            <Link href="/" className={`${homeLink} shrink-0 min-[761px]:w-[210px]`}>
              <Image src="/megatravel-logo.png" alt="Mega Travel" width={1600} height={536}
                sizes="(max-width: 760px) 141px, 126px" className="h-[47px] w-auto min-[761px]:h-[42px]" />
            </Link>
            <nav aria-label="Navegación principal" className="hidden h-full items-center gap-[18px] text-[11px] font-[550] min-[761px]:flex min-[1101px]:gap-[30px] min-[1101px]:text-xs">
              <a href="#catalogo" aria-current="page" className={`${homeLink} relative h-full font-[650] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-[3px] after:bg-home-accent`}>{homeCopy.nav.catalog}</a>
              <a href={homeCopy.cafe} target="_blank" rel="noopener noreferrer"
                className={`${homeLink} h-full gap-[5px] text-home-nav-muted hover:text-home-navy`}>
                {homeCopy.nav.cafe}
                <HomeIcon name="arrowUpRight" className="size-[13px] shrink-0" strokeWidth={2} />
                <span className="sr-only">{homeCopy.newTab}</span>
              </a>
            </nav>
            {whatsappHref && <a href={whatsappHref} target="_blank" rel="noopener noreferrer"
              className={`${homeLink} justify-center gap-2 rounded-home-md border border-home-border p-2 text-[9px] font-semibold hover:bg-home-contact-hover min-[361px]:p-2.5 min-[361px]:text-[10px] min-[761px]:min-h-0 min-[761px]:text-[11px] min-[1101px]:px-[15px] min-[1101px]:py-[11px]`}>
              <HomeIcon name="headphones" className="size-[17px] shrink-0" strokeWidth={2} />
              <span>{homeCopy.nav.team}</span>
              <HomeIcon name="arrowUpRight" className="hidden size-3.5 shrink-0 min-[761px]:block" strokeWidth={2} />
              <span className="sr-only">{homeCopy.newTab}</span>
            </a>}
          </div>
        </header>
        <main className={`${homeWidth} min-w-0 flex-1`}>
          {children}
          <AgencyHelp whatsappHref={whatsappHref} />
        </main>
        <SiteFooter contacts={homeChannels} legalNotice={legalNotice} />
        <WhatsAppContact href={whatsappHref} />
      </div>
    );
  }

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

function AgencyHelp({ whatsappHref }: { whatsappHref: string | null }) {
  const { eyebrow, title, description, action } = homeCopy.help;
  return (
    <section aria-labelledby="agency-help" className="flex flex-col items-start gap-4 py-7 min-[761px]:flex-row min-[761px]:items-center min-[761px]:gap-5 min-[761px]:py-[34px]">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-home-help-icon-bg text-home-navy min-[761px]:size-[66px]">
        <HomeIcon name="support" className="size-6 min-[761px]:size-8" />
      </span>
      <div className="flex-1">
        <p className="text-xs font-bold tracking-wider text-home-navy">{eyebrow}</p>
        <h2 id="agency-help" className="my-1 text-xl font-bold text-home-ink">{title}</h2>
        <p className="text-sm text-home-ink-body">{description}</p>
      </div>
      {whatsappHref && <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={`${teamLink} shrink-0`}>
        {action}
      </a>}
    </section>
  );
}

function SiteFooter({ contacts, legalNotice }: {
  contacts: readonly (readonly [string | null | undefined, string | false | null | undefined])[];
  legalNotice?: string | null;
}) {
  const { tagline, social, groups, contact, address, website, legal, copyright } = homeCopy.footer;
  const footerLink = `${homeLink} hover:underline`;
  return (
    <footer className="bg-home-blue text-white">
      <div className={`${homeWidth} grid gap-8 py-9 text-sm min-[641px]:grid-cols-2 min-[1101px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)]`}>
        <div>
          <Link href="/" className={homeLink}><Brand className="h-auto w-[164px]" /></Link>
          <p className="mt-2">{tagline}</p>
          <ul className="mt-4 flex flex-wrap gap-1">
            {social.map(([icon, label, href]) => <li key={icon}><a href={href} aria-label={label}
              className={`${homeLink} justify-center rounded-full border border-white/40 hover:bg-home-orange focus-visible:bg-home-orange`}>
              <HomeIcon name={icon} className="size-5" />
            </a></li>)}
          </ul>
        </div>
        {groups.map(({ title, links }) => <div key={title}>
          <h2 className="text-base font-bold">{title}</h2>
          <ul>{links.map(([label, href]) => <li key={label}><a href={href} className={footerLink}>{label}</a></li>)}</ul>
        </div>)}
        <div>
          <h2 className="text-base font-bold">{contact}</h2>
          <address className="mt-2 not-italic">
            <p>{address}</p>
            <ul>
              {contacts.map(([value, href]) => value && href && <li key={href}><a href={href} className={footerLink}>{value}</a></li>)}
              <li><a href={website[1]} className={footerLink}>{website[0]}</a></li>
            </ul>
          </address>
        </div>
      </div>
      <div className={`${homeWidth} border-t border-white/40 pt-3 pb-6 text-xs max-[761px]:pb-20`}>
        {legalNotice?.trim() && <p>{legalNotice}</p>}
        <div className="flex flex-wrap items-center justify-between gap-x-5">
          <p>{copyright(new Date().getFullYear())}</p>
          <ul className="flex flex-wrap gap-x-5">
            {legal.map(([label, href]) => <li key={label}><Link href={href} className={footerLink}>{label}</Link></li>)}
          </ul>
        </div>
      </div>
    </footer>
  );
}
