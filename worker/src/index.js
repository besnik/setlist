// The entry of the Worker `setlist` (live-room.md, ADR P-0016): the server of the
// live room. Static files keep priority: Cloudflare serves every file of the app
// itself and calls this code only for an address that is no file; the router
// (router.js) answers `/api/…` and gives 404 to anything else.
//
// The runtime takes every export of this module as a handler or a class of the Worker
// (a Durable Object, from T-203): it exports nothing else, or the Worker fails to start.
//
// Logging (Workers Logs): Cloudflare records each call's method, address and request
// headers (values of headers whose name holds `token`, `key`, `secret` or `auth` are
// redacted). So no token or key ever goes into an address, and a header that carries
// one is named with one of those words. This code logs only unexpected errors.

import { error, route } from './router.js';

export default {
  /**
   * The Worker's entry: every call that is no static file of the app.
   * @param {Request} request
   * @param {object} env
   * @returns {Promise<Response>}
   */
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (failure) {
      // Only the error: never the request, whose headers may carry a key or a token.
      console.error('Unexpected error of the server:', failure);
      return error(500, 'unavailable');
    }
  },
};
