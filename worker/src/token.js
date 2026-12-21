// Secrets of the live room (live-room.md, *Security*; ADR P-0016): the leader token
// (T-205) and a member's secret (T-207). Pure rules, without the runtime's modules,
// so the router and unit tests in Node use them too. The server gives a secret once, in
// the body of its answer, and keeps only its hash (SHA-256), never the secret itself.

/** Random bytes of one secret: 256 bits, so it can be neither guessed nor reversed from its hash. */
const SECRET_BYTES = 32;

/** A secret in its one form: base64url without padding, 43 characters. */
export const SECRET_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * SHA-256 of a text, as 64 hex digits. Also the hash of a band access key (band-key.js).
 * @param {string} text
 * @returns {Promise<string>}
 */
export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * A new secret from Web Crypto (not Math.random).
 * @returns {string} 43 characters of base64url
 */
export function randomSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(SECRET_BYTES));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Whether two hashes are the same, compared in constant time: the time never tells how
 * many leading digits of a guess were right (live-room.md, *Security*).
 * @param {unknown} a 64 hex digits
 * @param {unknown} b 64 hex digits
 * @returns {boolean} false for anything that is not two texts of the same length
 */
export function sameHash(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || a.length === 0) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
}
