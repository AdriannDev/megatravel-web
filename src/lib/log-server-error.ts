import { unstable_rethrow } from "next/navigation";
import { getDbErrorCode } from "./db-error-code";

// Server-only. Use constant operation names and log only recognized error names.
const safeNames = new Set([
  "Error", "AggregateError", "EvalError", "RangeError", "ReferenceError", "SyntaxError", "TypeError", "URIError",
  "AbortError", "TimeoutError", "DrizzleError", "DrizzleQueryError", "DatabaseError",
]);

export function logServerError<T>(operation: string, error: unknown, fallback: T): T {
  try {
    // Recognize Next's server control flow while preserving the caller's existing fallback.
    unstable_rethrow(error);

    if (error instanceof Error && error.name === "ForbiddenError" && "code" in error && error.code === "FORBIDDEN") return fallback;

    const name = error instanceof Error && safeNames.has(error.name) ? error.name : "Error";
    const code = getDbErrorCode(error);
    console.error(code ? `${operation} ${name} ${code}` : `${operation} ${name}`);
  } catch {
    return fallback;
  }
  return fallback;
}
