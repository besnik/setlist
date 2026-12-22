// The band access key (live-room.md, *Band access key* and *Security*; ADR P-0016): the
// permission to create rooms, given by the CEO to a band's leader, e.g. `K7QF-2MZD-9XPA`.
// Pure rules, without the runtime's modules, so the router and unit tests in Node use
// them too. The app sends the key in the header `x-band-key`, whose value Workers Logs
// redacts (index.js). The Worker hashes the key before it calls the Lobby: the key itself never
// reaches the Lobby, and the Lobby stores only the hash (lobby.js, table `keys`).
//
// Why a plain SHA-256: a key holds about 59 bits of chance (12 characters of 31), so no
// list of guesses can reverse its hash, and a salt or a slow hash would add nothing.
// The Lobby finds a key by its hash; the time of that lookup can tell at most something
// about the hash of the caller's own input, never about a valid key.

import { sha256Hex } from './token.js';

/** The header that carries the key (only to create a room); never the address. */
export const BAND_KEY_HEADER = 'x-band-key';

/** The characters of a key: digits and capitals without 0, 1, I, L and O, which are easy to misread. */
export const KEY_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Characters of a key without its dashes. */
export const KEY_LENGTH = 12;

/** A key in its one form: 12 characters of the alphabet, no dashes. */
const KEY_PATTERN = new RegExp(`^[${KEY_ALPHABET}]{${KEY_LENGTH}}$`);

/** A key's label, e.g. `K-008`: no personal data, given by the Lobby in order (lobby.js, `createKey`). */
export const LABEL_PATTERN = /^K-\d{3,6}$/;

/** Longer input is no key; it is refused before any work on it. */
const MAX_INPUT_LENGTH = 64;

/**
 * The key in its one form: the user may type it in any letter case, with or without the
 * dashes and spaces (live-room.md, *Band access key*).
 * @param {unknown} text the key as the app sent it
 * @returns {string | null} 12 capitals and digits, or null when it is no key
 */
export function normalizeKey(text) {
  if (typeof text !== 'string' || text.length > MAX_INPUT_LENGTH) return null;
  const key = text.replace(/[\s-]/g, '').toUpperCase();
  return KEY_PATTERN.test(key) ? key : null;
}

/**
 * The hash of a key as the Lobby stores it: SHA-256 of its one form, as 64 hex digits.
 * @param {unknown} text the key as the app sent it
 * @returns {Promise<string | null>} null when the text is no key (the caller answers
 *   `key-invalid` without asking the Lobby)
 */
export async function hashKey(text) {
  const key = normalizeKey(text);
  if (key === null) return null;
  return sha256Hex(key);
}

/**
 * A new key from Web Crypto (not Math.random), in the form the CEO gives to a band:
 * three groups of four, e.g. `K7QF-2MZD-9XPA` (T-213). Each character is drawn without
 * bias: a random byte past the last whole multiple of the alphabet's length is drawn again.
 * @returns {string}
 */
export function randomKey() {
  const size = KEY_ALPHABET.length;
  const below = 256 - (256 % size);
  let key = '';
  while (key.length < KEY_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(KEY_LENGTH))) {
      if (byte < below && key.length < KEY_LENGTH) key += KEY_ALPHABET[byte % size];
    }
  }
  return key.match(/.{4}/g).join('-');
}
