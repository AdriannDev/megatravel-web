"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, use, useId, useRef, useState } from "react";
import { formatShortDate } from "../../../../lib/content/format";
import { useToast } from "../../_ui/toast";
import type { unreadAlerts } from "../../../../lib/operations/alert-list";
import { alertLevels, alertTone } from "../_ui/alert-level";

// Spec 019 R8 «Avisos de devolución», from operaciones-next/components/operations-notices.tsx and
// cms-prototipo/src/admin-topbar.css (.mt-admin-notice-*). The 34 px bell keeps a 44 px target (UX7).

export type UnreadAlerts = Awaited<ReturnType<typeof unreadAlerts>>;
type MarkRead = (keys: string[] | "all") => Promise<unknown>;

const toggle =
  "relative grid size-[34px] place-items-center rounded-xl border border-mt-border text-mt-ink transition-colors before:absolute before:-inset-[5px] before:content-[''] hover:border-mt-border-strong hover:bg-mt-blue-soft";
const action =
  "inline-flex min-h-11 items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition-colors hover:border-mt-border-strong hover:bg-mt-blue-soft";

const failed = (result: unknown) => typeof result === "object" && result !== null && "error" in result;

export function NoticeMenu({ notices, markRead }: { notices: UnreadAlerts | null; markRead: MarkRead }) {
  const [open, setOpen] = useState(false);
  const bell = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const router = useRouter();
  const { toast } = useToast();
  const count = notices?.count ?? 0;

  const close = () => {
    setOpen(false);
    bell.current?.focus();
  };
  const report = (result: unknown) => {
    if (failed(result)) toast("No se pudieron marcar los avisos como leídos.", "error");
  };

  return (
    <div onKeyDown={(event) => { if (open && event.key === "Escape") close(); }}>
      <button
        ref={bell}
        type="button"
        className={toggle}
        aria-label={count ? `Avisos (${count} sin leer)` : "Avisos"}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
      >
        <Bell size={19} aria-hidden="true" />
        {count > 0 && (
          <span aria-hidden="true" className="absolute -top-1 -right-[3px] min-w-4 rounded-[10px] border border-white bg-mt-orange px-1 text-[11px]/4 font-bold text-mt-ink-strong tabular-nums">
            {count}
          </span>
        )}
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute right-5 top-[calc(100%+5px)] z-40 max-h-[70vh] w-[min(340px,calc(100%-24px))] overflow-y-auto rounded-[10px] border border-mt-border bg-white p-[11px] shadow-[0_8px_28px_#0a264627] max-sm:right-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-base/normal font-[740] tracking-[-0.025em] text-mt-ink">Avisos de devolución</h2>
            <button type="button" className={`${action} border-transparent text-mt-blue`} onClick={close}>Cerrar</button>
          </div>
          {notices === null ? (
            <div className="my-3 text-mt-muted">
              <p role="status">No se pudieron cargar los avisos.</p>
              <button type="button" className="min-h-11 font-semibold text-mt-blue underline-offset-2 hover:underline" onClick={() => router.refresh()}>
                Reintentar
              </button>
            </div>
          ) : (
            <>
              {notices.latest.slice(0, 5).map((alert) => (
                <Link
                  key={alert.key}
                  href={`/admin/operaciones/salidas/${encodeURIComponent(alert.departureId)}/plazos`}
                  data-alert-level={alert.level}
                  className={`group mt-1.5 grid gap-0.5 rounded-[7px] px-2.5 py-2 ${alertTone[alert.level]}`}
                  onClick={() => {
                    void markRead([alert.key]).then(report);
                    setOpen(false);
                  }}
                >
                  <strong className="group-hover:underline">{alert.programName}</strong>
                  <span className="text-xs">{`${alertLevels[alert.level].label} · ${alert.dueOn ? formatShortDate(alert.dueOn) : "—"}`}</span>
                </Link>
              ))}
              {count === 0 && <p className="my-3 text-mt-muted">Estás al día con tus avisos.</p>}
            </>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-3">
            <Link className={`${action} border-mt-border text-mt-ink`} href="/admin/operaciones/alertas" onClick={() => setOpen(false)}>
              Ver alertas
            </Link>
            {count > 0 && (
              <button
                type="button"
                className={`${action} border-mt-border text-mt-ink`}
                onClick={() => {
                  bell.current?.focus();
                  void markRead("all").then((result) => {
                    report(result);
                    router.refresh();
                  });
                }}
              >
                Marcar como leídos
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function LoadedNotices({ notices, markRead }: { notices: Promise<UnreadAlerts | null>; markRead: MarkRead }) {
  return <NoticeMenu notices={use(notices)} markRead={markRead} />;
}

/** The bell of the top bar; the count streams in without blocking the frame. */
export default function NoticeBell({ notices, markRead }: { notices: Promise<UnreadAlerts | null>; markRead: MarkRead }) {
  return (
    <Suspense fallback={<span aria-hidden="true" className={toggle}><Bell size={19} /></span>}>
      <LoadedNotices notices={notices} markRead={markRead} />
    </Suspense>
  );
}
