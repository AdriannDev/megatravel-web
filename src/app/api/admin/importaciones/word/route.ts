import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "../../../../../db/client";
import { sessions, users } from "../../../../../db/schema";
import { isSameOrigin } from "../../../../../lib/auth/same-origin";
import { SESSION_COOKIE, hashToken, redactDbErrors } from "../../../../../lib/auth/session";
import { listCatalogItems } from "../../../../../lib/content/catalogs";
import { can } from "../../../../../lib/content/permissions";
import {
  MAX_WORD_BYTES, WORD_TIMEOUT_MS, WordReadError, readWord, resolveWordCatalogs,
} from "../../../../../lib/imports/word";
import { wordBlock, wordIssue } from "../../../../../lib/imports/word/types";
import { readMediaUpload } from "../../../../../lib/media/picker";

const MAX_ANALYSES = 2;
let activeAnalyses = 0;

const noStore = { "cache-control": "no-store" };
const fail = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message, details: [] } }, { status, headers: noStore });

// A preview leaves expired sessions untouched as well.
async function readSession(token: string) {
  const [session] = await redactDbErrors("wordImportSession", () => getDb()
    .select({ role: users.role, mustChangePassword: users.mustChangePassword })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date()), eq(users.active, true))));
  return session;
}

async function loadCatalogs(allowRates: boolean) {
  const [countries, airlines, hotelCategories] = await redactDbErrors("wordImportCatalogs", () => Promise.all([
    listCatalogItems("country"), listCatalogItems("airline"), allowRates ? listCatalogItems("hotelCategory") : [],
  ]));
  return { countries, airlines, hotelCategories };
}

async function preview(request: Request, options: { allowRates: boolean; allowDepartures: boolean; deadline: number }, signal: AbortSignal) {
  const checkTime = () => {
    if (signal.aborted || performance.now() >= options.deadline) throw new WordReadError("timeout");
  };
  const body = request.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>(), { signal });
  // The body is locked by pipeThrough. Build a fresh request from the metadata.
  const opts = { method: request.method, headers: request.headers, body, signal, duplex: "half" } as RequestInit;
  const upload = await readMediaUpload(new Request(request.url, opts), MAX_WORD_BYTES);
  checkTime();
  if (upload.error === "too_large") {
    return fail(413, "PAYLOAD_TOO_LARGE", "El archivo supera 10 MiB. Elige un Word más pequeño.");
  }
  if (upload.error || [...upload.form.keys()].length !== 1 || !/\.docx$/i.test(upload.file.name) || !upload.file.size) {
    return fail(400, "VALIDATION_ERROR", "Elige un único documento .docx para analizar.");
  }
  const bytes = new Uint8Array(await upload.file.arrayBuffer());
  checkTime();
  const data = readWord(bytes, options);
  const restricted = wordBlock([], false, [wordIssue("forbidden")]);
  if (!options.allowRates) {
    for (const block of ["rates", "hotels", "supplements", "notes"] as const) data.blocks[block] = restricted;
  }
  if (!options.allowDepartures) {
    data.blocks.departures = restricted;
    data.issues = data.issues.filter(({ code, field }) => code !== "departure_dates" && field !== "departures");
  }
  const catalogs = await loadCatalogs(options.allowRates);
  checkTime();
  resolveWordCatalogs(data, catalogs, checkTime);
  return Response.json({ data }, { headers: noStore });
}

export async function POST(request: Request) {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const session = token && await readSession(token);
  if (!session) return fail(401, "UNAUTHENTICATED", "Inicia sesión para importar el Word.");
  if (session.mustChangePassword || !can("programs.write", session.role) || !isSameOrigin(request)) {
    return fail(403, "FORBIDDEN", "La sesión no permite importar el Word desde esta solicitud.");
  }
  if (activeAnalyses >= MAX_ANALYSES) return fail(429, "busy", "Hay dos análisis en curso. Inténtalo de nuevo en unos segundos.");

  activeAnalyses++;
  const deadline = performance.now() + WORD_TIMEOUT_MS;
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, request.signal]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const expiry = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new WordReadError("timeout"));
      }, WORD_TIMEOUT_MS);
    });
    const options = { deadline, allowRates: can("rates.write", session.role), allowDepartures: can("departures.write", session.role) };
    return await Promise.race([expiry, preview(request, options, signal)]);
  } catch (error) {
    if (!(error instanceof WordReadError)) throw error;
    const status = error.code === "timeout" ? 408 : error.code.endsWith("_limit") ? 413 : 400;
    return fail(status, error.code, error.message);
  } finally {
    clearTimeout(timer);
    controller.abort();
    activeAnalyses--;
  }
}
