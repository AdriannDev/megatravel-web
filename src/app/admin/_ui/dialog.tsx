"use client";

/**
 * AdminDialog — the CMS modal (spec 018 UX2; prototype modals `fixed inset-0` with a ✕ header), on a native `<dialog>`.
 *
 * Mount it to open it and unmount it to close it: `{open && <AdminDialog … onClose={() => setOpen(false)} />}`.
 *
 * Props:
 * - `title` (string): `<h2>` referenced by `aria-labelledby`.
 * - `description?` (ReactNode): line under the title, referenced by `aria-describedby`.
 * - `children?`: body. Mark an element with `data-initial-focus` to focus it instead of «Cerrar».
 * - `footer?`: actions, right-aligned under the body.
 * - `onClose()`: called by «Cerrar», Escape on this dialog (not on a nested one) and a click that starts and ends on the backdrop.
 * - `busy?` (boolean): while saving, Escape, the backdrop and «Cerrar» do nothing.
 * - `alert?` (boolean): `role="alertdialog"` for confirmations.
 * - `size?`: "md" (448 px, default) | "lg" (672 px) | "xl" (896 px).
 *
 * Opens with `showModal()` and returns focus to the element that had it when it unmounts.
 */
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

type AdminDialogProps = {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  busy?: boolean;
  alert?: boolean;
  size?: "md" | "lg" | "xl";
};

const sizes = { md: "max-w-md", lg: "max-w-2xl", xl: "max-w-4xl" };

export function AdminDialog({ title, description, children, footer, onClose, busy = false, alert = false, size = "md" }: AdminDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pressedOnBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;
    const trigger = document.activeElement as (HTMLElement & { isConnected?: boolean }) | null;
    if (!element.open) element.showModal();
    (element.querySelector<HTMLElement>("[data-initial-focus]") ?? closeRef.current)?.focus();
    return () => {
      element.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  const dismiss = () => { if (!busy) onClose(); };

  return (
    <dialog
      ref={dialogRef}
      role={alert ? "alertdialog" : undefined}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        // A nested dialog's Escape bubbles here through React; only this dialog's own cancel closes it.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        dismiss();
      }}
      onMouseDown={(event) => { pressedOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (pressedOnBackdrop.current && event.target === event.currentTarget) dismiss();
        pressedOnBackdrop.current = false;
      }}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${sizes[size]} overflow-hidden rounded-2xl border border-mt-border bg-white p-0 text-mt-ink shadow-xl backdrop:bg-slate-900/50`}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header className="flex items-start gap-3 border-b border-mt-border py-2 ps-5 pe-2">
          <div className="min-w-0 flex-1 py-2.5">
            <h2 id={titleId} className="text-base font-extrabold text-mt-ink wrap-anywhere">{title}</h2>
            {description && <p id={descriptionId} className="mt-0.5 text-sm text-mt-secondary">{description}</p>}
          </div>
          <button ref={closeRef} type="button" aria-label="Cerrar" disabled={busy} onClick={dismiss}
            className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg text-mt-muted transition-colors hover:bg-mt-canvas hover:text-mt-ink disabled:opacity-50">
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-mt-border bg-mt-canvas px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  );
}
