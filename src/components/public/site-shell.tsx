import Image from "next/image";
import Link from "next/link";
import React, { type ReactNode } from "react";
import { whatsappQuoteUrl } from "../../lib/content/format";
import { homeCopy } from "../../lib/content/home-copy";
import type { PublicPageAnalytics } from "../../lib/content/public-metadata";
import { PrivacyControls } from "./privacy-controls";
import type { AgencyContact } from "../programs/program-detail";
import { HomeIcon, SocialIcon } from "./home-icons";
import { WhatsAppContact } from "./whatsapp-contact";

const container = "mx-auto w-full max-w-7xl px-4";
const link = "inline-flex min-h-11 min-w-11 items-center rounded text-web-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";
const homeWidth = "mx-auto w-[min(1320px,calc(100%-80px))] max-[1101px]:w-[calc(100%-48px)] max-[761px]:w-[calc(100%-36px)] max-[361px]:w-[calc(100%-28px)]";
const homeLink = "inline-flex min-h-11 min-w-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2";
// Prototype `operaciones-next/components/home/chrome.tsx` DEFAULT_CONTACT (agency line 480 0033).
const DEFAULT_TEAM_CONTACT = "https://api.whatsapp.com/send?phone=5114800033&text=Hola%20quiero%20cotizar%20un%20producto";
const footerLink = "inline-flex min-h-6 items-center focus-visible:outline-2 focus-visible:outline-offset-2";

type PublicShellProps = {
  analytics?: PublicPageAnalytics | null;
  children: ReactNode;
  contact?: AgencyContact | null;
  legalNotice?: string | null;
  variant?: "default" | "home" | "detail";
};

export function PublicShell({ children, contact, legalNotice, analytics, variant = "default" }: PublicShellProps) {
  const email = contact?.email?.trim();
  const phone = contact?.phone?.trim().replace(/[\s().-]/g, "");
  const whatsapp = contact?.whatsapp?.trim().replace(/[\s().-]/g, "");
  const channels = [
    ["Correo", email && /^[^\s@?&#/:\\%]+@[^\s@?&#/:\\%]+$/.test(email) && `mailto:${encodeURIComponent(email).replace("%40", "@")}`],
    ["Teléfono", phone && /^\+?\d+$/.test(phone) && `tel:${phone}`],
    ["WhatsApp", whatsapp && /^\+?\d+$/.test(whatsapp) && whatsappQuoteUrl(whatsapp, homeCopy.whatsapp.message)],
  ] as const;

  if (variant !== "default") {
    const detail = variant === "detail";
    const whatsappHref = whatsapp && /^\+?[1-9]\d{5,14}$/.test(whatsapp) ? channels[2][1] || null : null;
    const { email: fixedEmail, phone: fixedPhone, whatsapp: fixedWhatsapp } = homeCopy.footer;
    // Prototype header: «Equipo comercial» is always there; without a configured WhatsApp it uses the prototype's default.
    const teamHref = whatsappHref ?? DEFAULT_TEAM_CONTACT;
    const chrome = detail ? " print:hidden" : "";
    const footerContacts: FooterContacts = {
      email: email && channels[0][1] ? [email, channels[0][1]] : fixedEmail,
      phone: channels[1][1] ? [contact?.phone?.trim() ?? "", channels[1][1]] : fixedPhone,
      whatsapp: whatsappHref ? [contact?.whatsapp?.trim() ?? "", whatsappHref] : [fixedWhatsapp, null],
    };

    return (
      <div className={`flex min-h-screen min-w-0 flex-col bg-home-surface font-home text-home-ink wrap-anywhere${detail ? " max-[760px]:pb-[calc(83px+env(safe-area-inset-bottom))] print:pb-0" : ""}`}>
        <a href={detail ? "#detalle" : "#catalogo"} className={`${chrome} sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-home-md focus:bg-home-surface focus:p-3 focus:text-home-navy focus:outline-2`}>{detail ? "Saltar al programa" : homeCopy.skip}</a>
        <div className={`bg-home-blue text-white${chrome}`}>
          <div role="region" aria-label="Información para agencias" className={`${homeWidth} flex h-7 items-center justify-center gap-4 text-[8px] tracking-[0.035em] min-[761px]:h-[31px] min-[761px]:justify-between min-[761px]:text-[10px]`}>
            <span className="hidden items-center gap-2 min-[761px]:flex">
              <HomeIcon name="plane" className="size-3 shrink-0" strokeWidth={2} />
              {homeCopy.utility[0]}
            </span>
            <span>{homeCopy.utility[1]}</span>
          </div>
        </div>
        <header className={`border-b border-home-border-subtle bg-home-surface text-home-navy${chrome}`}>
          <div className={`${homeWidth} flex h-[75px] items-center justify-between gap-[15px] min-[761px]:h-[88px] min-[1101px]:gap-7`}>
            <Link href="/" className={`${homeLink} shrink-0 min-[761px]:w-[210px]`}>
              <Image src="/megatravel-logo.png" alt="Mega Travel" width={1600} height={536}
                sizes="(max-width: 760px) 141px, 126px" className="h-[47px] w-auto min-[761px]:h-[42px]" />
            </Link>
            <nav aria-label="Navegación principal" className="ml-auto hidden h-full items-center gap-[18px] text-[11px] font-[550] min-[761px]:flex min-[1101px]:gap-[30px] min-[1101px]:text-xs">
              <a href={detail ? "/#catalogo" : "#catalogo"} aria-current={detail ? undefined : "page"}
                className={`${homeLink} relative h-full font-[650] aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-[3px] aria-[current=page]:after:rounded-[3px] aria-[current=page]:after:bg-home-accent`}>{homeCopy.nav.catalog}</a>
              <a href={homeCopy.cafe} target="_blank" rel="noopener noreferrer"
                className={`${homeLink} h-full gap-[5px] text-home-nav-muted hover:text-home-navy`}>
                {homeCopy.nav.cafe}
                <HomeIcon name="arrowUpRight" className="size-[13px] shrink-0" strokeWidth={2} />
                <span className="sr-only">{homeCopy.newTab}</span>
              </a>
            </nav>
            <a href={teamHref} target="_blank" rel="noopener noreferrer"
              className={`${homeLink} justify-center gap-2 rounded-home-md border border-home-border p-2 text-[9px] font-semibold hover:bg-home-contact-hover min-[361px]:p-2.5 min-[361px]:text-[10px] min-[761px]:min-h-0 min-[761px]:text-[11px] min-[1101px]:px-[15px] min-[1101px]:py-[11px]`}>
              <HomeIcon name="headphones" className="size-[17px] shrink-0" strokeWidth={2} />
              <span>{homeCopy.nav.team}</span>
              <HomeIcon name="arrowUpRight" className="hidden size-3.5 shrink-0 min-[761px]:block" strokeWidth={2} />
              <span className="sr-only">{homeCopy.newTab}</span>
            </a>
          </div>
        </header>
        <main id={detail ? "detalle" : undefined} tabIndex={detail ? -1 : undefined} className={`${detail ? "w-full" : homeWidth} min-w-0 flex-1`}>
          {children}
          {!detail && <AgencyHelp whatsappHref={whatsappHref} />}
        </main>
        <SiteFooter contacts={footerContacts} legalNotice={legalNotice} className={chrome}>
          <PrivacyControls analytics={analytics} detail={detail} />
        </SiteFooter>
        {!detail && whatsappHref && <aside aria-label="Contacto por WhatsApp"><WhatsAppContact href={whatsappHref} /></aside>}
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
      <footer className="border-t border-web-border pb-[var(--cookie-notice-height,0px)]">
        <div className={`${container} grid gap-4 py-4`}>
          {channels.some(([, href]) => href) && <section aria-labelledby="footer-contact">
            <h2 id="footer-contact" className="text-xl font-semibold">Contacto comercial</h2>
            <ul className="flex flex-wrap gap-x-4">{channels.map(([label, href]) => href && (
              <li key={label}><a href={href} className={link}>{label}</a></li>
            ))}</ul>
          </section>}
          {legalNotice?.trim() && <p className="text-sm text-web-muted">{legalNotice}</p>}
          <PrivacyControls analytics={analytics} />
        </div>
      </footer>
    </div>
  );
}

type FooterContacts = {
  email: readonly [string, string];
  phone: readonly [string, string];
  whatsapp: readonly [string, string | null];
};

function NewTab() {
  return <span className="sr-only">{homeCopy.newTab}</span>;
}

function AgencyHelp({ whatsappHref }: { whatsappHref: string | null }) {
  const { eyebrow, title, description, action } = homeCopy.help;
  return (
    <section aria-labelledby="agency-help" className="flex flex-wrap items-center gap-[14px] py-[27px] min-[761px]:flex-nowrap min-[761px]:gap-5 min-[761px]:py-[34px]">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-home-help-icon-bg text-home-navy min-[761px]:size-[66px]">
        <HomeIcon name="headphones" className="h-[30px] w-[25px] min-[761px]:w-[30px]" strokeWidth={2} />
      </span>
      <div className="w-[calc(100%-65px)] min-[761px]:w-auto">
        <p className="flex items-center text-[6.5px] font-[750] tracking-[1.2px] text-home-eyebrow min-[761px]:text-[9px]">{eyebrow}</p>
        <h2 id="agency-help" className="my-[7px] text-base leading-normal font-[650] tracking-[-0.4px] text-home-ink min-[761px]:mt-[9px] min-[761px]:text-xl">{title}</h2>
        <p className="text-xs leading-[1.7] text-home-muted min-[761px]:leading-normal">{description}</p>
      </div>
      {whatsappHref && <a href={whatsappHref} target="_blank" rel="noopener noreferrer"
        className="mt-1 ml-[63px] inline-flex min-h-11 items-center justify-center gap-[9px] rounded-home-md border border-home-outline-border bg-home-surface px-[18px] py-2.5 text-[11px] leading-[1.4] font-semibold whitespace-nowrap text-home-navy hover:border-home-outline-hover-border hover:bg-home-outline-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy min-[761px]:mt-0 min-[761px]:ml-auto min-[761px]:text-xs">
        {action} <HomeIcon name="arrowUpRight" className="size-4 shrink-0" strokeWidth={2} />
        <NewTab />
      </a>}
    </section>
  );
}

function SiteFooter({ contacts, legalNotice, className = "", children }: { contacts: FooterContacts; legalNotice?: string | null; className?: string; children: ReactNode }) {
  const { tagline, social, socialLabel, groups, contact, address, website, legal, copyright } = homeCopy.footer;
  const navLink = `${footerLink} gap-[5px] text-[12.5px] leading-[1.45] hover:text-home-footer-hover focus-visible:text-home-footer-hover`;
  const contactLink = "rounded-sm hover:text-home-footer-hover hover:underline hover:underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2";
  const contactIcon = "mt-0.5 size-4 shrink-0 text-home-orange";
  const [whatsappLabel, whatsappHref] = contacts.whatsapp;
  return (
    <footer className={`bg-home-blue pb-[var(--cookie-notice-height,0px)] text-white${className}`}>
      <div className={`${homeWidth} grid grid-cols-1 gap-7 pt-[34px] pb-7 min-[601px]:grid-cols-2 min-[601px]:gap-x-7 min-[601px]:gap-y-8 min-[601px]:pt-10 min-[601px]:pb-8 min-[1001px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)] min-[1001px]:gap-9 min-[1001px]:pt-12 min-[1001px]:pb-10`}>
        <div className="flex flex-col items-start gap-4">
          <Link href="/" className={footerLink}>
            <Image src="/megatravel-logo.png" alt="Mega Travel" width={1600} height={536} sizes="161px"
              className="h-[47px] w-auto brightness-0 invert min-[761px]:h-[54px]" />
          </Link>
          <p className="max-w-[310px] text-[12.5px] leading-[1.7] text-white/92 max-[1000px]:max-w-full">{tagline}</p>
          <ul aria-label={socialLabel} className="mt-1 flex flex-wrap gap-2.5">
            {social.map(([icon, label, href]) => <li key={icon}><a href={href} target="_blank" rel="noopener noreferrer"
              aria-label={`${label} de Mega Travel Perú${homeCopy.newTab}`} title={label}
              className="grid size-[38px] place-items-center rounded-full border border-white/25 bg-white/10 motion-safe:transition hover:-translate-y-0.5 hover:border-home-orange hover:bg-home-orange focus-visible:border-home-orange focus-visible:bg-home-orange focus-visible:outline-2 focus-visible:outline-offset-2">
              <SocialIcon name={icon} />
            </a></li>)}
          </ul>
        </div>
        {groups.map(({ title, label, links }) => <nav key={title} aria-label={label}>
          <h2 className="mb-4 text-[13.5px] font-extrabold tracking-[0.06em] uppercase">{title}</h2>
          <ul className="grid gap-2.5">{links.map(([text, href]) => <li key={text}>
            <a href={href} target="_blank" rel="noopener noreferrer" className={navLink}>
              {text}<HomeIcon name="arrowUpRight" className="size-[13px] shrink-0 opacity-85" strokeWidth={2} /><NewTab />
            </a>
          </li>)}</ul>
        </nav>)}
        <div>
          <h2 className="mb-4 text-[13.5px] font-extrabold tracking-[0.06em] uppercase">{contact}</h2>
          <address className="not-italic">
            <ul className="grid gap-[11px] text-[12.5px] leading-[1.55]">
              <li className="flex items-start gap-2.5"><HomeIcon name="mapPin" className={contactIcon} strokeWidth={2} /><span>{address}</span></li>
              <li className="flex items-start gap-2.5"><HomeIcon name="phone" className={contactIcon} strokeWidth={2} />
                <span>
                  <a href={contacts.phone[1]} className={contactLink}>{contacts.phone[0]}</a>
                  {" · "}
                  {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={contactLink}>{whatsappLabel}<NewTab /></a> : whatsappLabel}
                </span>
              </li>
              <li className="flex items-start gap-2.5"><HomeIcon name="mail" className={contactIcon} strokeWidth={2} />
                <a href={contacts.email[1]} className={contactLink}>{contacts.email[0]}</a></li>
              <li className="flex items-start gap-2.5"><HomeIcon name="globe" className={contactIcon} strokeWidth={2} />
                <a href={website[1]} target="_blank" rel="noopener noreferrer" className={contactLink}>{website[0]}<NewTab /></a></li>
            </ul>
          </address>
        </div>
      </div>
      <div className={`${homeWidth} flex flex-wrap items-center justify-between gap-[14px] border-t border-white/18 py-5 text-[11.5px] max-[600px]:flex-col max-[600px]:items-start max-[600px]:gap-2.5 max-[600px]:text-[11px] max-[760px]:pb-20`}>
        {legalNotice?.trim() && <p className="w-full">{legalNotice}</p>}
        <p>{copyright(new Date().getFullYear())}</p>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <li>{children}</li>
          {legal.map(([label, href]) => <li key={label}>{href.startsWith("/")
            ? <Link href={href} className={`${homeLink} hover:underline hover:underline-offset-3 hover:opacity-85`}>{label}</Link>
            : <a href={href} target="_blank" rel="noopener noreferrer" className={`${homeLink} hover:underline hover:underline-offset-3 hover:opacity-85`}>{label}<NewTab /></a>}</li>)}
        </ul>
      </div>
    </footer>
  );
}
