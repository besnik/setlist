// The entry of the Worker `setlist`: the server of the live room (live-room.md, ADR P-0016)
// and the count of the openings of the app (usage-statistics.md, ADR P-0018). Static files
// keep priority: Cloudflare serves every file of the app itself and calls this code only
// for an address that is no file, and for `sw.js` (T-292, app-opening.js); the router
// (router.js) answers them, `/api/…` too, and gives 404 to anything else.
//
// The runtime takes every export of this module as a handler or a class of the Worker
// (a Durable Object): it exports nothing else, or the Worker fails to start. The
// handler's code lives in router.js, so unit tests run it in Node without the runtime's
// `cloudflare:` modules, which only the Durable Objects import.
//
// Logging (Workers Logs): Cloudflare records each call's method, address and request
// headers (values of headers whose name holds `token`, `key`, `secret` or `auth` are
// redacted). So no token or key ever goes into an address, and a header that carries
// one is named with one of those words. This code logs only unexpected errors.

import { handle } from './router.js';

export { Lobby } from './lobby.js';
export { Room } from './room.js';

export default { fetch: handle };
