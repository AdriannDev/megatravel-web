// Creates the first Administrador (spec 001b R11). Usage: npm run admin:create -- <email>
// The generated password goes to stdout once and nowhere else. Errors are codes on stderr.
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { getDb } from "../src/db/client.ts";
import { users } from "../src/db/schema.ts";
import { hashPassword } from "../src/lib/auth/password.ts";

// 24 random bytes → 32 base64url characters (R11 asks for 20 or more).
const PASSWORD_BYTES = 24;
// Serialises concurrent runs so two of them cannot both create an Administrador.
const LOCK_KEY = sql`hashtext('megatravel:admin:create')`;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Code =
  | "USAGE"
  | "INVALID_EMAIL"
  | "ADMIN_EXISTS"
  | "EMAIL_TAKEN"
  | "DATABASE_URL_MISSING"
  | "DATABASE_ERROR";

// No parameter properties: Node type stripping does not support them.
class AdminCreateError extends Error {
  readonly code: Code;
  constructor(code: Code) {
    super(code);
    this.code = code;
  }
}

async function createAdmin(email: string, passwordHash: string) {
  await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);
    if ((await tx.$count(users, eq(users.role, "administrador"))) > 0) {
      throw new AdminCreateError("ADMIN_EXISTS");
    }
    if ((await tx.$count(users, eq(users.email, email))) > 0) {
      throw new AdminCreateError("EMAIL_TAKEN");
    }
    await tx.insert(users).values({ email, passwordHash, role: "administrador" });
  });
}

async function main(args: string[]) {
  if (args.length !== 1) throw new AdminCreateError("USAGE");
  const email = args[0].trim().toLowerCase();
  if (!EMAIL.test(email)) throw new AdminCreateError("INVALID_EMAIL");
  if (!process.env.DATABASE_URL) throw new AdminCreateError("DATABASE_URL_MISSING");

  const password = randomBytes(PASSWORD_BYTES).toString("base64url");
  await createAdmin(email, await hashPassword(password));
  process.stdout.write(`${password}\n`);
}

// Only the SQLSTATE or errno: driver messages may echo query parameters such as the hash.
function causeCode(error: unknown): string {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: unknown };
  if (typeof code === "string") return code;
  return cause ? causeCode(cause) : "";
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  const code = error instanceof AdminCreateError ? error.code : "DATABASE_ERROR";
  const detail = code === "DATABASE_ERROR" ? ` ${causeCode(error)}` : "";
  process.stderr.write(`admin:create ${code}${detail}\n`);
  process.exitCode = code === "USAGE" ? 2 : 1;
} finally {
  if (process.env.DATABASE_URL) await getDb().$client.end();
}
