"use client";

import { useEffect, useId, useRef, useState } from "react";
import { safeHttpsUrl } from "../../lib/content/format";

type ProgramActionBarProps = {
  title: string;
  shareUrl?: string | null;
  downloads?: {
    wordUrl?: string | null;
    pdfUrl?: string | null;
    socialContentUrl?: string | null;
  };
  showPendingActions?: boolean;
};

const action = "inline-flex min-h-11 min-w-11 items-center rounded-lg border border-web-border bg-web-surface px-3 py-2 text-sm font-semibold text-web-brand disabled:text-web-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

export function ProgramActionBar({ title, shareUrl, downloads, showPendingActions }: ProgramActionBarProps) {
  const url = safeHttpsUrl(shareUrl);
  const publicUrl = url && !/^\/admin(?:\/|$)/i.test(new URL(url).pathname) ? url : null;
  const [expanded, setExpanded] = useState(false);
  const [copy, setCopy] = useState<{ url: string; copied: boolean } | null>(null);
  const shareButton = useRef<HTMLButtonElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);
  const copyField = useRef<HTMLInputElement>(null);
  const id = useId();
  const panelId = `${id}-share`;
  const unavailableId = `${id}-unavailable`;
  const copyStatusId = `${id}-copy`;
  const open = expanded && Boolean(publicUrl);
  const visibleCopy = copy?.url === publicUrl ? copy : null;
  const failedUrl = visibleCopy?.copied === false ? publicUrl : null;

  useEffect(() => {
    if (open) firstOption.current?.focus();
  }, [open]);

  useEffect(() => {
    if (failedUrl) {
      copyField.current?.focus();
      copyField.current?.select();
    }
  }, [failedUrl]);

  async function copyLink() {
    if (!publicUrl) return;
    setCopy(null);
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopy({ url: publicUrl, copied: true });
    } catch {
      setCopy({ url: publicUrl, copied: false });
    }
  }

  function closeShare() {
    setExpanded(false);
    shareButton.current?.focus();
  }

  const downloadActions = [
    ["Word", downloads?.wordUrl],
    ["PDF", downloads?.pdfUrl],
    ["Contenido para redes", downloads?.socialContentUrl],
  ] as const;
  const encodedUrl = encodeURIComponent(publicUrl ?? "");

  return (
    <div className="grid justify-items-start gap-2 font-sans print:hidden" onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        event.stopPropagation();
        closeShare();
      }
    }}>
      <div className="flex flex-wrap items-start gap-2">
        {downloadActions.map(([label, value], index) => {
          const href = safeHttpsUrl(value);
          if (href) return <a key={label} className={action} href={href} download>{label}</a>;
          if (!showPendingActions) return null;
          const pendingId = `${id}-pending-${index}`;
          return (
            <div key={label} className="grid justify-items-start gap-2">
              <button className={action} type="button" disabled aria-describedby={pendingId}>{label}</button>
              <span id={pendingId} className="text-sm text-web-muted">Disponible próximamente</span>
            </div>
          );
        })}
        <button className={action} type="button" onClick={() => window.print()}>Imprimir</button>
        <button className={action} type="button" onClick={copyLink} disabled={!publicUrl}
          aria-describedby={publicUrl ? undefined : unavailableId}>Copiar enlace</button>
        <div className="grid min-w-0 max-w-full justify-items-start gap-2">
          <button ref={shareButton} className={action} type="button" disabled={!publicUrl}
            aria-expanded={open} aria-controls={open ? panelId : undefined}
            aria-describedby={publicUrl ? undefined : unavailableId}
            onClick={() => open ? closeShare() : setExpanded(true)}>Compartir</button>
          {open && (
            <div id={panelId} className="flex max-w-full flex-wrap gap-2 rounded-lg border border-web-border bg-web-surface p-2">
              <button ref={firstOption} className={action} type="button" onClick={copyLink}>Copiar enlace</button>
              <a className={action} href={`https://wa.me/?text=${encodedUrl}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <a className={action} href={`mailto:?subject=${encodeURIComponent(title.replace(/[\r\n]+/g, " "))}&body=${encodedUrl}`}>Correo</a>
              <a className={action} href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank" rel="noopener noreferrer">Facebook</a>
            </div>
          )}
        </div>
      </div>
      {!publicUrl && (
        <p id={unavailableId} className="text-sm text-web-muted">Este programa aún no tiene un enlace público para compartir</p>
      )}
      <p id={copyStatusId} role="status" className="text-sm text-web-muted empty:absolute">
        {visibleCopy?.copied && "Enlace copiado"}
        {failedUrl && "No se pudo copiar. Selecciona y copia el enlace"}
      </p>
      {failedUrl && (
        <input ref={copyField} className={`${action} w-full font-normal`} aria-label="Enlace público"
          aria-describedby={copyStatusId} readOnly value={failedUrl} />
      )}
    </div>
  );
}
