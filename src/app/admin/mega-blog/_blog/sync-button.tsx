"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { buttonPrimary } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { syncMegaBlogAction } from "../actions";

type SyncResult = Awaited<ReturnType<typeof syncMegaBlogAction>>;

const SYNC_FAILED = "No se pudo leer el blog. Se mantienen los artículos anteriores.";
const errors = {
  rate_limited: ["Espera un minuto antes de volver a sincronizar", "warning"],
  sync_failed: [SYNC_FAILED, "error"],
  forbidden: ["No tienes permiso para sincronizar el blog.", "error"],
} as const;

/** «Sincronizar ahora» (spec 010 D7, UX8): real sync, toast per result and a refresh after `ok`. */
export function SyncButton() {
  const router = useRouter();
  const { toast } = useToast();
  const [syncing, startTransition] = useTransition();

  const sync = () => startTransition(async () => {
    const result = await syncMegaBlogAction().catch((): SyncResult => ({ error: "sync_failed" }));
    if (result.status === "ok") {
      toast(`Se sincronizaron ${result.itemsCount} artículos`);
      router.refresh();
    } else {
      const [message, tone] = errors[result.error];
      toast(message, tone);
    }
  });

  return (
    <button type="button" disabled={syncing} onClick={sync} className={buttonPrimary}>
      <RefreshCw className={`size-4 ${syncing ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden="true" />
      {syncing ? "Sincronizando…" : "Sincronizar ahora"}
    </button>
  );
}
