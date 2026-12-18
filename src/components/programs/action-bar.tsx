"use client";

/**
 * ProgramActionBar — program tools under the gallery (spec §3.3, brechas D5, prototype `Presentation.tsx` ProgramTools).
 * Task 3 places it after the countries panel of the media column. Hidden in print.
 *
 * Props:
 * - `title` (string): program title, sent to the share sheet.
 * - `shareUrl?` (string | null): public HTTPS address of the program; without it (or for an /admin URL) copy and share are disabled.
 * - `code?` and `downloads?`: generated Word/PDF routes for this program or configured HTTPS resources (spec 006).
 * - `showPendingActions?` (boolean): shows the missing downloads disabled with «Disponible próximamente».
 *
 * «Copiar enlace» copies the address and shows the «Enlace copiado» toast for 3.2 s; if the clipboard fails it opens a
 * dialog with the address selected. «Compartir» uses `navigator.share` and falls back to copying.
 */
import { Clapperboard, FileText, FileType, Link2, Share2 } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { safeHttpsUrl } from "../../lib/content/format";
import { trackPublicEvent } from "../public/ga4-analytics";
import { buttonSubtle, focusRing } from "./detail";
import { DetailDialog } from "./detail/dialog";

type ProgramActionBarProps = {
  code?: number;
  title: string;
  shareUrl?: string | null;
  downloads?: {
    wordUrl?: string | null;
    pdfUrl?: string | null;
    socialContentUrl?: string | null;
  };
  showPendingActions?: boolean;
};

const TOAST_MS = 3200;
const action = `${buttonSubtle} min-h-11 px-3 py-2 text-[13px] disabled:cursor-not-allowed disabled:opacity-60 max-[760px]:justify-start max-[760px]:px-2.5 max-[760px]:text-left`;

export function ProgramActionBar({ code, title, shareUrl, downloads, showPendingActions }: ProgramActionBarProps) {
  const url = safeHttpsUrl(shareUrl);
  const publicUrl = url && !/^\/admin(?:\/|$)/i.test(new URL(url).pathname) ? url : null;
  const [notice, setNotice] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const id = useId();
  const pendingId = `${id}-pending`;
  const unavailableId = `${id}-unavailable`;

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), TOAST_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  async function copyLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setNotice("Enlace copiado");
    } catch {
      setLinkOpen(true);
    }
  }

  async function share() {
    if (!publicUrl) return;
    trackPublicEvent({ name: "share_click", method: typeof navigator.share === "function" ? "native" : "copy" });
    if (typeof navigator.share !== "function") return copyLink();
    try {
      await navigator.share({ title, url: publicUrl });
    } catch (error) {
      if ((error as Error | undefined)?.name !== "AbortError") await copyLink();
    }
  }

  const base = `/programas/${code}/descargables`;
  const downloadActions = [
    ["Descargar Word", code && downloads?.wordUrl === `${base}/word` ? downloads.wordUrl : safeHttpsUrl(downloads?.wordUrl), FileType, "word"],
    ["Descargar PDF", code && downloads?.pdfUrl === `${base}/pdf` ? downloads.pdfUrl : safeHttpsUrl(downloads?.pdfUrl), FileText, "pdf"],
    ["Contenido para redes", safeHttpsUrl(downloads?.socialContentUrl), Clapperboard, "social"],
  ] as const;
  const hasPendingDownloads = showPendingActions && downloadActions.some(([, href]) => !href);
  const unavailable = publicUrl ? undefined : unavailableId;

  return (
    <div className="grid gap-2 print:hidden">
      <div data-program-actions role="group" aria-label="Material del programa" className="flex flex-wrap gap-2 max-[760px]:grid max-[760px]:grid-cols-2">
        {downloadActions.map(([label, href, Icon, type]) => {
          // Generated routes set Content-Disposition on success and can return a readable error page.
          if (href) return <a key={label} className={action} href={href} target="_blank" rel="noopener noreferrer" data-download={type}
            download={label !== "Contenido para redes" && !href.startsWith("/")}>
            <Icon aria-hidden="true" size={16} className="shrink-0" />{label}<span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>;
          return showPendingActions
            ? <button key={label} className={action} type="button" disabled aria-describedby={pendingId}><Icon aria-hidden="true" size={16} className="shrink-0" />{label}</button>
            : null;
        })}
        <button className={action} type="button" onClick={() => {
          trackPublicEvent({ name: "share_click", method: "copy" });
          return copyLink();
        }} disabled={!publicUrl} aria-describedby={unavailable}><Link2 aria-hidden="true" size={16} />Copiar enlace</button>
        <button className={action} type="button" onClick={share} disabled={!publicUrl} aria-describedby={unavailable}><Share2 aria-hidden="true" size={16} />Compartir</button>
      </div>
      {hasPendingDownloads && <p id={pendingId} className="text-xs text-home-catalog-muted">Disponible próximamente</p>}
      {!publicUrl && <p id={unavailableId} className="text-xs text-home-catalog-muted">Este programa aún no tiene un enlace público para compartir</p>}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-6 right-6 z-40 max-[760px]:inset-x-3 max-[760px]:bottom-[calc(95px+env(safe-area-inset-bottom))] max-[760px]:flex max-[760px]:justify-center">
        {notice && <p className="max-w-80 rounded-detail-md bg-home-ink px-4 py-3 font-home text-sm text-white shadow-detail-media-card">{notice}</p>}
      </div>
      {linkOpen && publicUrl && (
        <DetailDialog size="compact" title="Compartir programa" subtitle={title} onClose={() => setLinkOpen(false)}>
          <label className="grid gap-2 text-sm font-semibold text-home-ink">
            Enlace al programa
            <input readOnly value={publicUrl} data-initial-focus onFocus={(event) => event.currentTarget.select()}
              className={`min-h-11 w-full rounded-home-md border border-home-outline-border bg-home-bg px-3 font-normal text-home-ink-body ${focusRing}`} />
          </label>
          <p className="mt-3 text-xs text-home-catalog-muted">No se pudo copiar automáticamente. Selecciona el enlace y cópialo.</p>
        </DetailDialog>
      )}
    </div>
  );
}
