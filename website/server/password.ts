import { createHash, randomInt, timingSafeEqual } from "node:crypto";

const SALT_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const SALT_LENGTH = 16;

/** The result of SHA256_PassHash in Pawn: SHA-256 of the password followed by the salt, in upper case. */
export function hashPassword(password: string, salt: string) {
  return createHash("sha256").update(password + salt).digest("hex").toUpperCase();
}

export function makeSalt() {
  return Array.from({ length: SALT_LENGTH }, () => SALT_CHARS[randomInt(SALT_CHARS.length)]).join("");
}

/** An empty salt marks an old MD5 account. The game replaces its hash at the next login in the game. */
export function checkPassword(password: string, hash: string, salt: string) {
  const actual = salt === "" ? createHash("md5").update(password).digest("hex") : hashPassword(password, salt);
  const a = Buffer.from(actual.toUpperCase());
  const b = Buffer.from(hash.toUpperCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
