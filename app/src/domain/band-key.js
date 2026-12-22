// The band access key as text (live-room.md, *Band access key*): its characters, its one
// form, and how the app shows it. The one place of these rules: the server
// (worker/src/band-key.js, which also makes and hashes keys) imports them from here, as
// it may import the domain layer. Whether a key is valid only the server knows. Pure.

/** The characters of a key: digits and capitals without 0, 1, I, L and O, which are easy to misread. */
export const KEY_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Characters of a key without its dashes. */
export const KEY_LENGTH = 12;

/** A key in its one form: 12 characters of the alphabet, no dashes. */
const KEY_PATTERN = new RegExp(`^[${KEY_ALPHABET}]{${KEY_LENGTH}}$`);

/** Longer input is no key; it is refused before any work on it. */
const MAX_INPUT_LENGTH = 64;

/**
 * The key in its one form: the user may type it in any letter case, with or without the
 * dashes and spaces.
 * @param {unknown} text
 * @returns {string | null} 12 capitals and digits, or null when it is no key
 */
export function normalizeKey(text) {
  if (typeof text !== 'string' || text.length > MAX_INPUT_LENGTH) return null;
  const key = text.replace(/[\s-]/g, '').toUpperCase();
  return KEY_PATTERN.test(key) ? key : null;
}

/**
 * A stored key as Settings show it: only its first group, e.g. `K7QF-••••-••••`.
 * @param {string} key in its one form
 */
export const maskKey = (key) => `${key.slice(0, 4)}-••••-••••`;

/**
 * What the user typed so far, shown as a key: capitals in groups of four with dashes.
 * Nothing but spaces, dashes and other marks is dropped, so a wrong key stays wrong.
 * @param {string} text
 */
export const groupKey = (text) => (text.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase().match(/.{1,4}/gu) ?? []).join('-');
