import { connection } from "next/server";
import { loadPublishedCatalogSnapshot } from "../../../../../lib/content/public-catalog";
import { parsePublicProgramCode } from "../../../../../lib/content/public-detail";

const probe = (status: 200 | 404) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

/** Spec 004 R16: body-less availability probe for src/proxy.ts, backed by the cached snapshot of R20 (HEAD only). */
export async function HEAD(_request: Request, { params }: { params: Promise<{ codigo: string }> }) {
  await connection();
  const code = parsePublicProgramCode((await params).codigo);
  if (code === null) return probe(404);
  const snapshot = await loadPublishedCatalogSnapshot();
  return probe(snapshot.some((entry) => entry.program.code === code) ? 200 : 404);
}
