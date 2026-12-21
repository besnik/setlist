// The tries of each address (live-room.md, *Limits*, *Security* and *Privacy*; T-210):
// how many rooms an address tried to create, and how many wrong band access keys and
// wrong PINs it sent, each in its own window of time. The Lobby keeps them (lobby.js).
// Pure rules, without the runtime's modules, so unit tests in Node use them.
//
// The counts live only in memory, never in a table (CEO, 2026-12-21): no table of the
// server holds an address, not even as a hash. When the Lobby is idle for a while,
// Cloudflare takes it out of memory and the counts start again from zero. That costs a
// limit nothing while someone is trying fast (the Lobby stays in memory); only a very
// slow caller, a try every minute or two, gets past the hourly limit of wrong keys, and
// a key holds about 59 bits of chance.
//
// A window is fixed: it starts with the first try of the address and lasts its time; a
// try after it starts a new one.

import { LIMITS } from './limits.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** What is counted, with its limit and its window (milliseconds). */
export const TRIES = Object.freeze({
  create: { limit: LIMITS.roomsPerAddressPerMinute, window: MINUTE }, // every try to create a room
  key: { limit: LIMITS.failedKeyChecksPerAddressPerHour, window: HOUR }, // a key not valid or revoked
  pin: { limit: LIMITS.pinTriesPerAddressPerMinute, window: MINUTE }, // a PIN of no live room
});

/** Above this many entries, the ones whose window has passed are dropped (at most every PRUNE_EVERY). */
const PRUNE_ABOVE = 1000;
const PRUNE_EVERY = 10 * 1000;

export class AddressTries {
  /** @type {Map<string, { start: number, count: number, window: number }>} kind and address → its window */
  #windows = new Map();
  #prunedAt = 0;

  /**
   * The window of an address that still runs at `now`, or undefined.
   * @param {keyof typeof TRIES} kind
   * @param {string} address
   * @param {number} now milliseconds
   */
  #window(kind, address, now) {
    const window = this.#windows.get(`${kind} ${address}`);
    return window && now - window.start < window.window ? window : undefined;
  }

  /**
   * Whether an address has used up its tries of a kind: it is then refused before
   * anything is checked, so a limit of guessing cannot be passed by a lucky guess.
   * @param {keyof typeof TRIES} kind
   * @param {string} address as `addressOf` (address.js) gives it
   * @param {number} now milliseconds
   * @returns {boolean}
   */
  over(kind, address, now) {
    return (this.#window(kind, address, now)?.count ?? 0) >= TRIES[kind].limit;
  }

  /**
   * Counts one try of an address.
   * @param {keyof typeof TRIES} kind
   * @param {string} address
   * @param {number} now milliseconds
   */
  count(kind, address, now) {
    const window = this.#window(kind, address, now);
    if (window) window.count += 1;
    else this.#windows.set(`${kind} ${address}`, { start: now, count: 1, window: TRIES[kind].window });
    this.#prune(now);
  }

  /** How many windows are kept (tests). */
  get size() {
    return this.#windows.size;
  }

  /**
   * Drops the windows that have passed, so memory never grows without end.
   * @param {number} now milliseconds
   */
  #prune(now) {
    if (this.#windows.size <= PRUNE_ABOVE || now - this.#prunedAt < PRUNE_EVERY) return;
    this.#prunedAt = now;
    for (const [name, window] of this.#windows) {
      if (now - window.start >= window.window) this.#windows.delete(name);
    }
  }
}
