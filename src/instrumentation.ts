import { PHASE_PRODUCTION_BUILD } from "next/constants";

export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { NEXT_PHASE } = process.env;
    if (NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;

    let missing: string;
    if (!process.env.DATABASE_URL) {
      missing = "DATABASE_URL";
    } else if (typeof process.getBuiltinModule("node:crypto").argon2 !== "function") {
      missing = "crypto.argon2";
    } else {
      return;
    }

    // Next.js logs instrumentation errors but can keep the server process running.
    process.getBuiltinModule("node:fs").writeSync(process.stderr.fd, `${missing} is required\n`);
    process.exit(1);
  }
}
