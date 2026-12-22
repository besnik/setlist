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

import { KEY_ALPHABET, KEY_LENGTH, normalizeKey } from '../../app/src/domain/band-key.js';
import { BAND_KEY_HEADER } from '../../app/src/domain/room-protocol.js';
import { sha256Hex } from './token.js';

// The key's form, shared with the app.
export { BAND_KEY_HEADER, KEY_ALPHABET, KEY_LENGTH, normalizeKey };

/** A key's label, e.g. `K-008`: no personal data, given by the Lobby in order (lobby.js, `createKey`). */
export const LABEL_PATTERN = /^K-\d{3,6}$/;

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
