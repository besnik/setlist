// Counts the openings of the app (usage-statistics.md; ADR P-0018; T-292), apart from the
// live room: a browser asks for the app's service worker `sw.js` whenever the app is
// opened with a network, so that one file goes through this code (`run_worker_first` of
// wrangler.jsonc) and each such request is one opening.
//
// Updates of the app come through this file: it is served as it is, whatever happens to
// the counting. A preview has no dataset, so it counts nothing.
//
// The dataset `setlist_app_openings` (Analytics Engine, kept three months), one row per
// opening: the time (Cloudflare's), blob1 the country, blob2 the kind of device, blob3 the
// system, blob4 the browser. Never an address, the `User-Agent` itself or an identifier.
// The skill `usage-stats` and the CEO guide read the columns by their number: never
// reorder them, add a new one at the end.

import { deviceOf } from './device.js';

/** The address of the app's service worker, the same as in `run_worker_first`. */
export const SERVICE_WORKER_PATH = '/sw.js';

const UNKNOWN_COUNTRY = 'unknown';

/** Two letters of a country; Cloudflare says `XX` for an unknown one and `T1` for Tor. */
const countryOf = (request) => {
  const country = request.cf?.country;
  return /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : UNKNOWN_COUNTRY;
};

/** Whether a browser asks for its service worker; a script or a person sends no such header. */
const isOpening = (request) => request.method === 'GET' && request.headers.get('service-worker') === 'script';

/**
 * Writes one opening; a failure is only logged.
 * @param {Request} request
 * @param {{ writeDataPoint: (point: object) => void } | undefined} openings the dataset
 */
function count(request, openings) {
  if (!openings || !isOpening(request)) return;
  try {
    const { device, system, browser } = deviceOf(request.headers.get('user-agent'));
    openings.writeDataPoint({ indexes: ['opening'], blobs: [countryOf(request), device, system, browser] });
  } catch (failure) {
    console.error('An opening of the app was not counted:', failure);
  }
}

/**
 * Serves the app's service worker file and counts the opening.
 * @param {Request} request
 * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> }, OPENINGS?: object }} env
 * @returns {Promise<Response>} the answer of the static files, unchanged
 */
export function serveServiceWorker(request, env) {
  count(request, env.OPENINGS);
  return env.ASSETS.fetch(request);
}
