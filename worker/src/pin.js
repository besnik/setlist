// The PIN of a live room (live-room.md, *Words*): 4 digits, the address of one room,
// no secret. Pure rules, without the runtime's modules, so the router and unit tests
// in Node use them too. The Lobby (lobby.js) gives and frees PINs.

export { PIN_PATTERN } from '../../app/src/domain/led-room.js'; // the form of a PIN, shared with the app

const FIRST_PIN = 1000;
const PIN_COUNT = 9000;

/**
 * A random PIN, each equally likely (Web Crypto, not Math.random). 2^32 is not a
 * multiple of 9,000: the bias is below 1 in 400,000, too small to matter for an
 * address that is no secret.
 * @returns {string}
 */
export function randomPin() {
  const [value] = crypto.getRandomValues(new Uint32Array(1));
  return String(FIRST_PIN + (value % PIN_COUNT));
}
