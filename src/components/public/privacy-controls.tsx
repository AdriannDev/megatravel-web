"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { homeCopy } from "../../lib/content/home-copy";
import type { PublicPageAnalytics } from "../../lib/content/public-metadata";
import { buttonBlue, buttonOutline, focusRing } from "../programs/detail";
import { DetailDialog } from "../programs/detail/dialog";
import { Ga4Analytics, trackPublicEvent } from "./ga4-analytics";
import { usePrivacy } from "./privacy-state";

// Observe native links, including those rendered by Server Components and dialogs.
function trackLink(event: MouseEvent) {
  const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
  if (!link) return;
  const type = link.dataset.download;
  if (type === "word" || type === "pdf" || type === "social") {
    trackPublicEvent({ name: "download_click", type });
  } else if (link.protocol === "mailto:" || link.protocol === "tel:") {
    trackPublicEvent({ name: "contact_click", channel: link.protocol === "tel:" ? "phone" : "email" });
  } else if (link.hostname === "wa.me" || link.hostname === "api.whatsapp.com") {
    trackPublicEvent({ name: "contact_click", channel: "whatsapp" });
  }
}

const settings = "Preferencias de cookies";
const textAction = `inline-flex min-h-11 items-center justify-center font-semibold text-home-blue underline underline-offset-4 ${focusRing}`;
const rejected = { analytics: false, social: false };

export function PrivacyControls({ analytics, detail }: { analytics?: PublicPageAnalytics | null; detail?: boolean }) {
  const { ready, preferences, savePreferences } = usePrivacy();
  const [draft, setDraft] = useState<typeof preferences>(null);
  const [saved, setSaved] = useState(false);
  const footer = useRef<HTMLButtonElement>(null);
  const notice = useRef<HTMLElement>(null);
  const visible = !!analytics && ready && !preferences;

  useEffect(() => {
    if (!analytics) return;
    document.addEventListener("click", trackLink, true);
    return () => document.removeEventListener("click", trackLink, true);
  }, [analytics]);

  useLayoutEffect(() => {
    const banner = notice.current;
    if (!visible || !banner) return;
    const style = document.documentElement.style;
    const previousPadding = style.scrollPaddingBottom;
    const update = () => {
      style.setProperty("--cookie-notice-height", `${banner.offsetHeight}px`);
      style.scrollPaddingBottom = `${window.innerHeight - banner.getBoundingClientRect().top}px`;
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(banner);
    return () => {
      observer.disconnect();
      style.removeProperty("--cookie-notice-height");
      style.scrollPaddingBottom = previousPadding;
    };
  }, [visible]);

  function open() {
    setSaved(false);
    setDraft({ analytics: !!analytics && !!preferences?.analytics, social: !!preferences?.social });
  }

  function save(choice: typeof rejected) {
    savePreferences(choice);
    if (draft && visible) queueMicrotask(() => footer.current?.focus({ preventScroll: true }));
    setDraft(null);
    setSaved(true);
  }

  return <section>
    {analytics && <Ga4Analytics {...analytics} />}
    <button ref={footer} type="button" onClick={open} aria-haspopup="dialog"
      className="min-h-11 cursor-pointer underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2">
      {settings}
    </button>
    <span role="status" className="sr-only">{saved && "Preferencias guardadas"}</span>
    {visible && (
      <section ref={notice} aria-label="Cookies y privacidad"
        className={`fixed inset-x-0 bottom-0 z-30 max-h-[46dvh] overflow-auto border-t border-home-border bg-home-surface font-home text-sm text-home-ink-body print:hidden ${detail ? "max-[760px]:bottom-[calc(83px+env(safe-area-inset-bottom))]" : "pb-[env(safe-area-inset-bottom)]"}`}>
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 pt-4 pb-1 min-[601px]:px-6 min-[601px]:pb-4 min-[1001px]:flex-row min-[1001px]:items-center min-[1001px]:justify-between min-[1001px]:gap-8 min-[1102px]:px-10">
          <div className="max-w-[72ch]">
            <h2 className="mb-1 text-base font-bold text-home-ink">Cookies y privacidad</h2>
            <p>Usamos cookies para medir visitas. Al abrir una publicación te conectas con su red social.</p>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-x-3 min-[601px]:grid-cols-4">
            <button type="button" className={buttonBlue} onClick={() => save({ analytics: true, social: true })}>Aceptar</button>
            <button type="button" className={buttonBlue} onClick={() => save(rejected)}>Rechazar</button>
            <button type="button" className={textAction} aria-haspopup="dialog" onClick={open}>Configurar</button>
            <a className={textAction} href={homeCopy.footer.legal[0][1]} target="_blank" rel="noopener noreferrer">Privacidad</a>
          </div>
        </div>
      </section>
    )}
    {draft && (
      <DetailDialog title={settings} size="compact" onClose={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:enabled, input:enabled");
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (document.activeElement === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }
        }}>
        <div className="grid gap-5 text-sm leading-relaxed">
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" aria-label="Analítica" aria-describedby="analytics-info" className={`mt-0.5 size-5 shrink-0 accent-home-blue ${focusRing}`} disabled={!analytics}
              checked={draft.analytics} onChange={(event) => setDraft({ ...draft, analytics: event.currentTarget.checked })} />
            <span><strong className="block text-base text-home-ink">Analítica</strong>
              <span id="analytics-info">{analytics ? "Google Analytics usa cookies para medir visitas, descargas, contactos y acciones de compartir." : "La analítica está desactivada en este sitio."}</span></span>
          </label>
          <label className="flex min-h-11 items-start gap-3 border-t border-home-border pt-5">
            <input type="checkbox" aria-label="Contenido de redes" aria-describedby="social-info" className={`mt-0.5 size-5 shrink-0 accent-home-blue ${focusRing}`}
              checked={draft.social} onChange={(event) => setDraft({ ...draft, social: event.currentTarget.checked })} />
            <span><strong className="block text-base text-home-ink">Contenido de redes</strong>
              <span id="social-info">Permite reproducir publicaciones sin pedir permiso cada vez. Al pulsar te conectas con la red social, que puede usar cookies.</span></span>
          </label>
          <div className="flex flex-wrap gap-3 max-[500px]:flex-col">
            <button type="button" className={buttonBlue} onClick={() => save(draft)}>Guardar preferencias</button>
            <button type="button" className={buttonOutline} onClick={() => save(rejected)}>Rechazar todo</button>
          </div>
        </div>
      </DetailDialog>
    )}
  </section>;
}
