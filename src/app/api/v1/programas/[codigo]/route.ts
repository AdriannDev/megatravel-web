import { connection } from "next/server";
import { loadProgramsApiDetail } from "../../../../../lib/content/programs-api-data";
import { checkProgramsApiAccess, logProgramsApiResponse, programsApiError, programsApiJson } from "../../../../../lib/content/programs-api-http";
import { parseProgramsApiSections } from "../../../../../lib/content/programs-api-query";
import { parsePublicProgramCode } from "../../../../../lib/content/public-program-url";

async function readProgram(request: Request, params: Promise<{ codigo: string }>): Promise<Response> {
  const access = checkProgramsApiAccess(request);
  if (access instanceof Response) return access;

  const code = parsePublicProgramCode((await params).codigo);
  if (code === null) return programsApiError(404);
  const sections = parseProgramsApiSections(new URL(request.url).searchParams);
  if (!sections) return programsApiError(400);

  const result = await loadProgramsApiDetail(code, access.origin, sections);
  if (result.status !== 200) return programsApiError(result.status);
  return programsApiJson(result.detail, request.headers.get("If-None-Match"));
}

export async function GET(request: Request, { params }: { params: Promise<{ codigo: string }> }) {
  await connection();
  const start = performance.now();
  const response = await readProgram(request, params).catch(() => programsApiError(500));
  logProgramsApiResponse("/api/v1/programas/[codigo]", response, start);
  return response;
}
