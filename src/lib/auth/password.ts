import { argon2, randomBytes, timingSafeEqual } from "node:crypto";

// ADR-003: argon2id, OWASP minimum (19 MiB, 2 passes, 1 lane), 16-byte salt, 32-byte tag.
const PARAMS = { memory: 19456, passes: 2, parallelism: 1 } as const;
const SALT_BYTES = 16;
const TAG_BYTES = 32;
// Same shape as the users_password_hash_phc CHECK: salt ≥ 8 bytes, tag ≥ 4 bytes.
const PHC = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]{11,})\$([A-Za-z0-9+/]{6,})$/;

type Params = { memory: number; passes: number; parallelism: number };

function derive(password: string, nonce: Buffer, params: Params, tagLength: number) {
  return new Promise<Buffer>((resolve, reject) => {
    argon2("argon2id", { message: password, nonce, tagLength, ...params }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

const b64 = (buf: Buffer) => buf.toString("base64").replace(/=+$/, "");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const tag = await derive(password, salt, PARAMS, TAG_BYTES);
  const { memory: m, passes: t, parallelism: p } = PARAMS;
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${b64(salt)}$${b64(tag)}`;
}

export async function verifyPassword(password: string, phc: string): Promise<boolean> {
  const match = PHC.exec(phc);
  if (!match) return false;
  const [, m, t, p, salt, hash] = match;
  const expected = Buffer.from(hash, "base64");
  const params = { memory: Number(m), passes: Number(t), parallelism: Number(p) };
  const actual = await derive(password, Buffer.from(salt, "base64"), params, expected.length);
  return timingSafeEqual(actual, expected);
}
