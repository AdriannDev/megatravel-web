import { connection } from "next/server";
import { loadProgramsApiSummaries } from "../../../../lib/content/programs-api-data";
import { checkProgramsApiAccess, logProgramsApiResponse, programsApiError, programsApiJson } from "../../../../lib/content/programs-api-http";
import { pageProgramsApi, parseProgramsApiListQuery } from "../../../../lib/content/programs-api-query";

async function listPrograms(request: Request): Promise<Response> {
  const access = checkProgramsApiAccess(request);
  if (access instanceof Response) return access;

  const query = parseProgramsApiListQuery(new URL(request.url).searchParams);
  if (!query) return programsApiError(400);

  const summaries = await loadProgramsApiSummaries(access.origin);
  if (!summaries) return programsApiError(503);
  const result = pageProgramsApi(summaries, query);
  if (result.status !== 200) return programsApiError(result.status);
  return programsApiJson(result.page, request.headers.get("If-None-Match"));
}

export async function GET(request: Request) {
  await connection();
  const start = performance.now();
  const response = await listPrograms(request).catch(() => programsApiError(500));
  logProgramsApiResponse("/api/v1/programas", response, start);
  return response;
}
