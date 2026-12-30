const systemErrorCodes = new Set([
  "EAI_AGAIN",
  "ECONNABORTED",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTDOWN",
  "EHOSTUNREACH",
  "ENETDOWN",
  "ENETUNREACH",
  "ENOTCONN",
  "ENOTFOUND",
  "EPIPE",
  "ETIMEDOUT",
]);

export function getDbErrorCode(error: unknown): string | undefined {
  const cause = (error as { cause?: unknown } | null)?.cause;
  const candidates = [
    cause,
    cause instanceof AggregateError ? cause.errors[0] : undefined,
    error,
    error instanceof AggregateError ? error.errors[0] : undefined,
  ];

  for (const candidate of candidates) {
    const code = (candidate as { code?: unknown } | null)?.code;
    if (typeof code === "string" && (systemErrorCodes.has(code) || (code.length === 5 && /^[0-9A-Z]+$/.test(code)))) {
      return code;
    }
  }
}
