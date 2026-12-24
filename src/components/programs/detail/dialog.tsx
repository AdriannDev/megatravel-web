"use client";

/**
 * DetailDialog — the common dialog of the program page (UX4, prototype `common.tsx` Dialog).
 *
 * Mount it to open it and unmount it to close it: `{open && <DetailDialog … onClose={() => setOpen(false)} />}`.
 *
 * Props:
 * - `title` (string): heading, referenced by `aria-labelledby`.
 * - `eyebrow?`, `subtitle?` (string): small lines above and below the title.
 * - `children`: scrollable body. Mark an element with `data-initial-focus` to focus it instead of «Cerrar».
 * - `footer?`: actions bar under the body.
 * - `onClose()`: called by «Cerrar», Escape and a click that started and ended on the backdrop.
 * - `size?`: "default" (760 px) | "compact" (535 px) | "gallery" (1040 px, dark body) | "reference" (fixed height).
 * - `onKeyDown?`: extra keys, e.g. arrows in the gallery.
 *
 * Opens with `showModal()`, locks the page scroll while open and returns focus to the element that had it.
 */
import { X } from "lucide-react";
import { useEffect, useId, useRef, type KeyboardEventHandler, type ReactNode } from "react";
import { eyebrow as eyebrowStyle, iconButton } from ".";

type DetailDialogProps = {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  size?: "default" | "compact" | "gallery" | "reference";
  onKeyDown?: KeyboardEventHandler<HTMLDialogElement>;
};

const widths = {
  default: "w-[min(760px,calc(100%-48px))]",
  compact: "w-[min(535px,calc(100%-48px))]",
  gallery: "w-[min(1040px,calc(100%-48px))]",
  reference: "h-[min(760px,calc(100dvh-48px))] w-[min(760px,calc(100%-48px))]",
};

type Focusable = { focus: (options?: FocusOptions) => void };

export function DetailDialog({ title, eyebrow, subtitle, children, footer, onClose, size = "default", onKeyDown }: DetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const startedOnBackdrop = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = document.activeElement as Focusable | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    if (!dialog.open) dialog.showModal();
    root.style.overflow = "hidden";
    (dialog.querySelector<HTMLElement>("[data-initial-focus]") ?? closeRef.current)?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      root.style.overflow = overflow;
      queueMicrotask(() => {
        if (!document.querySelector("dialog[open]") && typeof trigger?.focus === "function") trigger.focus({ preventScroll: true });
      });
    };
  }, []);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId}
      className={`m-auto max-h-[calc(100dvh-48px)] max-w-full overflow-hidden rounded-home-xl border border-home-border bg-home-surface p-0 font-home text-home-ink-body shadow-detail-dialog
        backdrop:bg-detail-dialog-backdrop transition-opacity duration-200 ease-out starting:open:opacity-0 motion-reduce:transition-none
        max-[760px]:w-[calc(100%-24px)] max-[760px]:max-h-[calc(100dvh-24px)] print:hidden ${widths[size]}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => { startedOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (startedOnBackdrop.current && event.target === event.currentTarget) onClose();
      }}
      onKeyDown={onKeyDown}>
      <div className={`flex max-h-[inherit] flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] ${size === "reference" ? "h-full" : ""}`}>
        <header className="flex flex-none items-start justify-between gap-3.5 border-b border-home-ink-body px-7 pb-5 pt-6 max-[760px]:px-5">
          <div className="min-w-0">
            {eyebrow && <p className={eyebrowStyle}>{eyebrow}</p>}
            <h2 id={titleId} className={`text-2xl font-bold leading-tight tracking-[-.7px] text-home-ink text-balance ${eyebrow ? "mt-1.5" : ""}`}>{title}</h2>
            {subtitle && <p className="mt-2 text-xs leading-snug text-home-catalog-muted">{subtitle}</p>}
          </div>
          <button ref={closeRef} type="button" aria-label="Cerrar" className={iconButton} onClick={onClose}>
            <X aria-hidden="true" size={18} />
          </button>
        </header>
        <div className={`min-h-0 flex-auto overflow-auto overscroll-contain ${size === "gallery" ? "bg-home-ink" : "px-7 py-6 max-[760px]:px-5"}`}>
          {children}
        </div>
        {footer && (
          <footer className="flex flex-none flex-wrap items-center justify-end gap-2.5 border-t border-home-border bg-home-bg px-7 py-4 text-xs text-home-catalog-muted max-[760px]:px-5 [&>p]:mr-auto">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
