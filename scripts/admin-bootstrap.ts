import { sql } from "drizzle-orm";
import { getDb } from "../src/db/client.ts";
import { users } from "../src/db/schema.ts";
import { PHC } from "../src/lib/auth/password.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function main() {
  const { ADMIN_BOOTSTRAP_EMAIL, ADMIN_BOOTSTRAP_PASSWORD_HASH, RAILWAY_ENVIRONMENT_NAME } = process.env;
  if (!ADMIN_BOOTSTRAP_EMAIL || !ADMIN_BOOTSTRAP_PASSWORD_HASH) {
    process.stdout.write("admin:bootstrap skipped\n");
    return;
  }
  if (RAILWAY_ENVIRONMENT_NAME === "production") {
    process.stdout.write("admin:bootstrap refused in production\n");
    return;
  }

  const email = ADMIN_BOOTSTRAP_EMAIL.trim().toLowerCase();
  if (!EMAIL.test(email)) {
    process.stderr.write("admin:bootstrap INVALID_EMAIL\n");
    process.exitCode = 1;
    return;
  }
  const passwordHash = ADMIN_BOOTSTRAP_PASSWORD_HASH;
  if (!PHC.test(passwordHash)) {
    process.stderr.write("admin:bootstrap INVALID_HASH\n");
    process.exitCode = 1;
    return;
  }

  const db = getDb();
  try {
    await db.insert(users)
      .values({ email, passwordHash, role: "administrador" })
      .onConflictDoUpdate({
        target: users.email,
        set: { passwordHash, role: "administrador", failedAttempts: 0, lockedUntil: null, updatedAt: sql`now()` },
      });
  } finally {
    await db.$client.end();
  }
  process.stdout.write("admin:bootstrap ok\n");
}

// Driver messages may include query parameters such as the hash.
function causeCode(error: unknown): string {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: unknown };
  if (typeof code === "string") return code;
  return cause ? causeCode(cause) : "";
}

try {
  await main();
} catch (error) {
  const code = causeCode(error);
  const detail = code ? ` ${code}` : "";
  process.stderr.write(`admin:bootstrap DATABASE_ERROR${detail}\n`);
  process.exitCode = 1;
}
