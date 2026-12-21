import { unstable_rethrow } from "next/dist/client/components/unstable-rethrow";

// Server-only. Use constant operation names and log only recognized error names.
const safeNames = new Set([
  "Error", "AggregateError", "EvalError", "RangeError", "ReferenceError", "SyntaxError", "TypeError", "URIError",
  "AbortError", "TimeoutError", "DrizzleError", "DrizzleQueryError", "DatabaseError",
]);

export function logServerError<T>(operation: string, error: unknown, fallback: T): T {
  try {
    // Recognize Next's server control flow while preserving the caller's existing fallback.
    unstable_rethrow(error);

    const { code, cause } = (error ?? {}) as { code?: unknown; cause?: { code?: unknown } };
    if (error instanceof Error && error.name === "ForbiddenError" && code === "FORBIDDEN") return fallback;

    const name = error instanceof Error && safeNames.has(error.name) ? error.name : "Error";
    const sqlState = [cause?.code, code].find((value) =>
      typeof value === "string" && value.length === 5 && /^[0-9A-Z]+$/.test(value));
    console.error(sqlState ? `${operation} ${name} ${sqlState}` : `${operation} ${name}`);
  } catch {
    return fallback;
  }
  return fallback;
}
