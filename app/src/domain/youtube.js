// YouTube links of songs (product spec songs.md, "Video link"; ADR P-0011): reads the
// video id from a link the user typed or a file brought, and builds the only two
// addresses the app ever makes from it. The stored text never reaches the page: only
// an id that passed the pattern below does. Pure logic, no browser APIs.
//
// The link is read by hand, not with `URL`: `URL` quietly fixes what the spec rejects
// (a backslash becomes a slash, the default port 443 disappears, `%` codes in the query
// are decoded), so the raw text is checked part by part instead.

/** A video id: exactly 11 letters, digits, `-` or `_`. */
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// Spaces, control characters and backslashes are never part of a link the app reads
// (text around a link, `https:\\youtu.be\…`).
const NOT_IN_LINK = /[\s\u0000-\u001F\u007F\\]/;

// A scheme at the start: letters, digits, `+`, `.`, `-`, then `:`.
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const HTTP_SCHEME = /^https?:\/\//i;

// The id in a path: the segment after a prefix, with at most one `/` after it.
const ID_SEGMENT = '([A-Za-z0-9_-]{11})\\/?$';
const PATH_ID = new RegExp(`^\\/(?:shorts|live|embed)\\/${ID_SEGMENT}`);
const SHORT_PATH_ID = new RegExp(`^\\/${ID_SEGMENT}`);
const EMBED_PATH_ID = new RegExp(`^\\/embed\\/${ID_SEGMENT}`);

const WATCH_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);
const PATH_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);
const SHORT_HOST = 'youtu.be';
const NOCOOKIE_HOSTS = new Set(['youtube-nocookie.com', 'www.youtube-nocookie.com']);

// The host part: only letters, digits, dots and hyphens; a user name (`@`) or a port
// (`:`) makes it something else.
const HOST = /^[A-Za-z0-9.-]+$/;

/**
 * The video id of a YouTube link to one video, or null when the text is not a link
 * the app can read (songs.md, "Video link"): another host, a playlist or a channel, a
 * bad id, a user name or a port, another scheme, text around the link, …
 * @param {unknown} text
 * @returns {string | null}
 */
export function youtubeVideoId(text) {
  if (typeof text !== 'string' || text === '' || NOT_IN_LINK.test(text)) return null;
  let rest = text;
  if (SCHEME.test(rest)) {
    const scheme = rest.match(HTTP_SCHEME);
    if (!scheme) return null;
    rest = rest.slice(scheme[0].length);
  }
  const authority = rest.match(/^[^/?#]*/)[0];
  if (!HOST.test(authority)) return null;
  const host = authority.toLowerCase();
  rest = rest.slice(authority.length);
  const path = rest.match(/^[^?#]*/)[0];
  rest = rest.slice(path.length);
  const query = rest.startsWith('?') ? rest.slice(1).split('#')[0] : '';

  if (WATCH_HOSTS.has(host) && path === '/watch') return watchId(query);
  if (PATH_HOSTS.has(host)) return path.match(PATH_ID)?.[1] ?? null;
  if (host === SHORT_HOST) return path.match(SHORT_PATH_ID)?.[1] ?? null;
  if (NOCOOKIE_HOSTS.has(host)) return path.match(EMBED_PATH_ID)?.[1] ?? null;
  return null;
}

/**
 * The id in the first `v` parameter of a query, as written (a `%` code is not an id).
 * @param {string} query without the `?`
 * @returns {string | null}
 */
function watchId(query) {
  const parameter = query.split('&').find((part) => part === 'v' || part.startsWith('v='));
  const id = parameter?.slice(2) ?? '';
  return VIDEO_ID.test(id) ? id : null;
}

/**
 * Throws for a value that is not a video id: the addresses are built only from ids
 * that youtubeVideoId returned, so anything else is a bug in the caller.
 * @param {string} id
 */
function checkId(id) {
  if (typeof id !== 'string' || !VIDEO_ID.test(id)) throw new TypeError('Not a YouTube video id');
}

/**
 * The address of the privacy-friendly player of the video (ADR P-0011).
 * @param {string} id a video id (youtubeVideoId)
 * @returns {string}
 */
export function youtubeEmbedUrl(id) {
  checkId(id);
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1`;
}

/**
 * The address of the video on YouTube (Open in YouTube).
 * @param {string} id a video id (youtubeVideoId)
 * @returns {string}
 */
export function youtubeWatchUrl(id) {
  checkId(id);
  return `https://www.youtube.com/watch?v=${id}`;
}
