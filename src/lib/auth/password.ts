import { argon2, randomBytes, timingSafeEqual } from "node:crypto";

// ADR-003: argon2id, OWASP minimum (19 MiB, 2 passes, 1 lane), 16-byte salt, 32-byte tag.
const PARAMS = { memory: 19456, passes: 2, parallelism: 1 } as const;
const SALT_BYTES = 16;
const TAG_BYTES = 32;
// Exact output of hashPassword, same pattern as the users_password_hash_phc CHECK:
// ADR-003 parameters and canonical unpadded base64 of a 16-byte salt (22 chars) and 32-byte tag (43 chars).
export const PHC =
  /^\$argon2id\$v=19\$m=19456,t=2,p=1\$([A-Za-z0-9+/]{21}[AQgw])\$([A-Za-z0-9+/]{42}[AEIMQUYcgkosw048])$/;

function derive(password: string, nonce: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    argon2("argon2id", { message: password, nonce, tagLength: TAG_BYTES, ...PARAMS }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

const b64 = (buf: Buffer) => buf.toString("base64").replace(/=+$/, "");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const tag = await derive(password, salt);
  const { memory: m, passes: t, parallelism: p } = PARAMS;
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${b64(salt)}$${b64(tag)}`;
}

export async function verifyPassword(password: string, phc: string): Promise<boolean> {
  const match = PHC.exec(phc);
  if (!match) return false;
  const [, salt, hash] = match;
  const actual = await derive(password, Buffer.from(salt, "base64"));
  return timingSafeEqual(actual, Buffer.from(hash, "base64"));
}
