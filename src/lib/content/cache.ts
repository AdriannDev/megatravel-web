import { updateTag } from "next/cache";

// Spec 003 Parte 2 R15 (RNF-07): tags of the public cached loaders; CMS writes expire them at once.
export const PUBLIC_CATALOG_TAG = "public-catalog";
export const programTag = (code: number) => `public-program-${code}`;

// Next.js throws this when there is no request store (Vitest calling an action directly): nothing is cached there.
const OUTSIDE_NEXT = "updateTag can only be called from within a Server Action";

export function invalidatePublicCatalog() {
  try {
    updateTag(PUBLIC_CATALOG_TAG);
  } catch (error) {
    if (!(error instanceof Error && error.message.startsWith(OUTSIDE_NEXT))) throw error;
  }
}

/** Invalidates after a successful write; results with `error` (forbidden, validation, conflict…) leave the cache alone. */
export async function invalidateOnSuccess<T>(write: Promise<T>): Promise<T> {
  const result = await write;
  if (typeof result !== "object" || result === null || !("error" in result)) invalidatePublicCatalog();
  return result;
}
