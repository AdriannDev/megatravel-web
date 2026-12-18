import { connection } from "next/server";
import { loadPublishedCatalogSnapshot } from "../../../../../lib/content/public-catalog";
import { buildPublicProgramPath, parsePublicProgramCode } from "../../../../../lib/content/public-program-url";

const notAvailable = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

/** Spec 004 R16: body-less availability probe for src/proxy.ts, backed by the cached snapshot of R20 (HEAD only). */
export async function HEAD(_request: Request, { params }: { params: Promise<{ codigo: string }> }) {
  await connection();
  const code = parsePublicProgramCode((await params).codigo);
  if (code === null) return notAvailable();
  const snapshot = await loadPublishedCatalogSnapshot();
  const entry = snapshot.find(({ program }) => program.code === code);
  if (!entry) return notAvailable();
  return new Response(null, { headers: {
    "Cache-Control": "no-store",
    "X-Program-Canonical-Path": buildPublicProgramPath(code, entry.program.title),
  } });
}
