// The address of a caller for the per-address limits (live-room.md, *Limits* and
// *Privacy*; T-210). Pure rules, without the runtime's modules, so the router and unit
// tests in Node use them.
//
// Cloudflare sets the header `CF-Connecting-IP` on every call: the caller cannot choose
// it. One device on IPv6 holds a whole network of 2^64 addresses, so an IPv6 address
// counts by its first 64 bits (its /64): a caller cannot slip past a limit by changing
// the rest. The address is used only for the counts of the Lobby, kept in its memory
// (address-tries.js), never in a table or a log.
//
// Many phones can share one address: a band on the Wi-Fi of a club, or a mobile network.
// So the limits count only what one person does wrong or often (failed PINs and keys,
// rooms created), never joining a room.

/** The header that Cloudflare sets with the caller's address. */
export const ADDRESS_HEADER = 'cf-connecting-ip';

/** The address of a call without the header: only outside Cloudflare (a local server). */
export const UNKNOWN_ADDRESS = 'unknown';

const IPV4_PATTERN = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const GROUP_PATTERN = /^[0-9a-f]{1,4}$/;

/**
 * The first 4 groups of an IPv6 address, written in full (`2001:db8:0:0`), or null when
 * the text is no IPv6 address. An IPv4 address written into IPv6 (`::ffff:1.2.3.4`)
 * is answered as that IPv4 address.
 * @param {string} text
 * @returns {string | null}
 */
function ipv6Network(text) {
  const lower = text.toLowerCase();
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(lower);
  if (mapped) return mapped[1];
  const halves = lower.split('::');
  if (halves.length > 2) return null;
  const groupsOf = (half) => (half === '' ? [] : half.split(':'));
  const head = groupsOf(halves[0]);
  const tail = halves.length === 2 ? groupsOf(halves[1]) : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...head, ...Array(halves.length === 2 ? missing : 0).fill('0'), ...tail];
  if (!groups.every((group) => GROUP_PATTERN.test(group))) return null;
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':');
}

/**
 * The address a call is counted by: an IPv4 address as it is, an IPv6 address by its
 * /64, `unknown` without the header (or with a value that is no address).
 * @param {Request} request
 * @returns {string}
 */
export function addressOf(request) {
  const text = request.headers.get(ADDRESS_HEADER)?.trim() ?? '';
  if (IPV4_PATTERN.test(text)) return text;
  if (text.includes(':')) return ipv6Network(text) ?? UNKNOWN_ADDRESS;
  return UNKNOWN_ADDRESS;
}
