import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "../../../../../db/client";
import { sessions, users } from "../../../../../db/schema";
import { SESSION_COOKIE, hashToken, redactDbErrors } from "../../../../../lib/auth/session";
import { listCatalogItems } from "../../../../../lib/content/catalogs";
import { can } from "../../../../../lib/content/permissions";
import {
  MAX_WORD_BYTES, WORD_TIMEOUT_MS, WordReadError, readWord, resolveWordCatalogs,
} from "../../../../../lib/imports/word";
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

function sameOrigin(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  if (fetchSite === "cross-site" || (!origin && fetchSite === "same-site")) return false;
  if (origin === null) return true;
  // Next can use the internal URL behind the HTTPS proxy.
  const host = request.headers.get("host");
  const scheme = request.headers.get("x-forwarded-proto");
  const forwarded = host && (scheme === "https" || scheme === "http") ? `${scheme}://${host}` : null;
  return origin === forwarded || origin === new URL(request.url).origin;
}

async function loadCatalogs(allowRates: boolean) {
  const [countries, airlines, hotelCategories] = await redactDbErrors("wordImportCatalogs", () => Promise.all([
    listCatalogItems("country"), listCatalogItems("airline"), allowRates ? listCatalogItems("hotelCategory") : [],
  ]));
  return { countries, airlines, hotelCategories };
}

async function preview(request: Request, allowRates: boolean, deadline: number, signal: AbortSignal) {
  const checkTime = () => {
    if (signal.aborted || performance.now() >= deadline) throw new WordReadError("timeout");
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
  const data = readWord(bytes, { deadline, allowRates });
  const catalogs = await loadCatalogs(allowRates);
  checkTime();
  resolveWordCatalogs(data, catalogs, checkTime);
  return Response.json({ data }, { headers: noStore });
}

export async function POST(request: Request) {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const session = token && await readSession(token);
  if (!session) return fail(401, "UNAUTHENTICATED", "Inicia sesión para importar el Word.");
  if (session.mustChangePassword || !can("programs.write", session.role) || !sameOrigin(request)) {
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
    return await Promise.race([expiry, preview(request, can("rates.write", session.role), deadline, signal)]);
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
