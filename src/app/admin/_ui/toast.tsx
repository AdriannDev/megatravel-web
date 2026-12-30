"use client";

/**
 * Toaster + useToast — CMS notifications (spec 018 UX2; prototype `ToastContainer`).
 *
 * `<Toaster />` is mounted once by the CMS shell. Any client component calls
 * `const { toast, dismiss } = useToast()` and then `toast(message, tone?)`:
 * - `message` (string): short sentence in Spanish, e.g. «Cambios guardados».
 * - `tone?`: "success" (default) | "info" | "warning" | "error".
 * - returns the toast id, for `dismiss(id)`.
 *
 * Success, info and warning go to a polite live region (`role=status`); errors to `role=alert`.
 * Both regions are always rendered so screen readers announce later messages. At most 3 toasts;
 * each leaves after 5 s (errors 10 s) or with «Cerrar notificación». Form errors stay inline, not here.
 */
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from "lucide-react";
import { useSyncExternalStore } from "react";

type Tone = "success" | "info" | "warning" | "error";
type Toast = { id: number; message: string; tone: Tone };

const LIMIT = 3;
let toasts: readonly Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const EMPTY: readonly Toast[] = [];

function publish(next: readonly Toast[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

function dismiss(id: number) {
  if (toasts.some((toast) => toast.id === id)) publish(toasts.filter((toast) => toast.id !== id));
}

function toast(message: string, tone: Tone = "success") {
  const id = ++nextId;
  publish([...toasts, { id, message, tone }].slice(-LIMIT));
  setTimeout(() => dismiss(id), tone === "error" ? 10_000 : 5_000);
  return id;
}

const api = { toast, dismiss };

/** Not a React hook in practice (module store), named like one so call sites read as the prototype's `useCMS().showToast`. */
export function useToast() {
  return api;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

const tones = {
  success: { icon: CheckCircle2, className: "border-mt-blue-dark bg-mt-ink" },
  info: { icon: Info, className: "border-mt-secondary bg-mt-ink" },
  warning: { icon: TriangleAlert, className: "border-orange-700 bg-orange-950" },
  error: { icon: XCircle, className: "border-red-600 bg-red-950" },
} satisfies Record<Tone, { icon: typeof Info; className: string }>;

function ToastList({ items }: { items: readonly Toast[] }) {
  return (
    <ul className="grid gap-2">
      {items.map(({ id, message, tone }) => {
        const { icon: Icon, className } = tones[tone];
        return (
          <li key={id} className={`pointer-events-auto flex items-start gap-3 rounded-xl border py-1 ps-4 pe-1 text-sm text-white shadow-lg ${className}`}>
            <Icon className="mt-3.5 size-4 shrink-0 text-orange-400" aria-hidden="true" />
            <span className="flex-1 py-3 leading-snug">{message}</span>
            <button type="button" aria-label="Cerrar notificación" onClick={() => dismiss(id)}
              className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white">
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Toaster() {
  const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-5 z-[100] grid gap-2 sm:start-auto sm:end-5 sm:w-96">
      <div role="status" aria-live="polite">
        <ToastList items={items.filter(({ tone }) => tone !== "error")} />
      </div>
      <div role="alert">
        <ToastList items={items.filter(({ tone }) => tone === "error")} />
      </div>
    </div>
  );
}
