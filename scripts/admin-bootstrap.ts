import { registerHooks } from "node:module";
import { eq, sql } from "drizzle-orm";
import { getDb } from "../src/db/client.ts";
import { sessions, users } from "../src/db/schema.ts";
import { PHC } from "../src/lib/auth/password.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function main() {
  const args = process.argv.slice(2);
  const recover = args.length === 1 && args[0] === "--recover";
  if (args.length && !recover) {
    process.stderr.write("admin:bootstrap USAGE\n");
    process.exitCode = 1;
    return;
  }
  const { ADMIN_BOOTSTRAP_EMAIL, ADMIN_BOOTSTRAP_PASSWORD_HASH, RAILWAY_ENVIRONMENT_NAME } = process.env;
  if (RAILWAY_ENVIRONMENT_NAME === "production") {
    process.stdout.write("admin:bootstrap refused in production\n");
    if (recover) process.exitCode = 1;
    return;
  }
  if (!ADMIN_BOOTSTRAP_EMAIL || !ADMIN_BOOTSTRAP_PASSWORD_HASH) {
    if (recover) {
      process.stderr.write("admin:bootstrap MISSING_CONFIG\n");
      process.exitCode = 1;
    } else {
      process.stdout.write("admin:bootstrap skipped\n");
    }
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

  // As in sync-mega-blog.ts, resolve extensionless imports when running TypeScript directly in Node.
  registerHooks({
    resolve(specifier, context, nextResolve) {
      try {
        return nextResolve(specifier, context);
      } catch (error) {
        if (!/^\.\.?\/(?:.*\/)?[^./]+$/.test(specifier)) throw error;
        return nextResolve(`${specifier}.ts`, context);
      }
    },
  });
  const { recordCmsAudit } = await import("../src/lib/admin/audit.ts");
  const db = getDb();
  try {
    const found = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('megatravel:admin:create'))`);
      const [account] = recover
        ? await tx.update(users).set({
          passwordHash, role: "administrador", active: true, mustChangePassword: false,
          failedAttempts: 0, lockedUntil: null,
        }).where(eq(users.email, email)).returning({ id: users.id })
        : await tx.insert(users).values({ email, passwordHash, role: "administrador" })
          .onConflictDoNothing({ target: users.email }).returning({ id: users.id });
      if (!account) return false;
      if (recover) await tx.delete(sessions).where(eq(sessions.userId, account.id));
      await recordCmsAudit(tx, {
        actor: "admin-bootstrap", action: recover ? "recuperacion" : "alta", entity: "user", entityId: account.id,
      });
      return true;
    });
    if (recover && !found) {
      process.stderr.write("admin:bootstrap ACCOUNT_NOT_FOUND\n");
      process.exitCode = 1;
      return;
    }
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
