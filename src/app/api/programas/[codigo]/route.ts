import { connection } from "next/server";
import { getPublishedProgramJson } from "../../../../lib/content/export";

const MAX_INT = 2_147_483_647; // PostgreSQL integer (mtpe_code)
const notFound = () => Response.json({ error: { code: "NOT_FOUND", details: [] } }, { status: 404 });

/** Spec 002 R15: public JSON of a published program by MTPE code; anything else is 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ codigo: string }> }) {
  await connection();
  const { codigo } = await params;
  if (!/^\d{1,10}$/.test(codigo) || Number(codigo) > MAX_INT) return notFound();
  const program = await getPublishedProgramJson(Number(codigo));
  return program ? Response.json({ data: program }) : notFound();
}
