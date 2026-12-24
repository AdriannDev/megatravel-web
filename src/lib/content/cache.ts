import { updateTag } from "next/cache";

// Spec 003 Parte 2 R15 (RNF-07): tags of the public cached loaders; CMS writes expire them at once.
export const PUBLIC_CATALOG_TAG = "public-catalog";
export const programTag = (code: number) => `public-program-${code}`;

// Next.js throws this without a work store (Vitest, scripts, cron) and also in Route Handlers.
// Only tolerated outside a Next.js server (NEXT_RUNTIME unset), where nothing is cached; spec 003 Módulos.
const OUTSIDE_NEXT = "updateTag can only be called from within a Server Action";

export function invalidatePublicCatalog() {
  try {
    updateTag(PUBLIC_CATALOG_TAG);
  } catch (error) {
    const outsideServer = !process.env.NEXT_RUNTIME;
    if (!(outsideServer && error instanceof Error && error.message.startsWith(OUTSIDE_NEXT))) throw error;
  }
}

/** Invalidates after a successful write; results with `error` (forbidden, validation, conflict…) leave the cache alone. */
export async function invalidateOnSuccess<T>(write: Promise<T>): Promise<T> {
  const result = await write;
  if (typeof result !== "object" || result === null || !("error" in result)) invalidatePublicCatalog();
  return result;
}
