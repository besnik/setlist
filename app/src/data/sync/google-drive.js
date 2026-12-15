// The Google Drive connector (product spec sync.md, "Connect", "Coming back from the
// sign-in", "Sync now"; ADR P-0014): the first implementation of the sync connector
// contract (connectors.js) and the only module of the app with Google's name,
// addresses, sign-in, API calls and error reasons (ARCHITECTURE.md, "Layers of the app").
//
// - Sign-in: Google's token flow by a redirect, in our own code (no dependency, no
//   client secret, no refresh token). signIn() keeps a random `state` in this tab's
//   sessionStorage and leaves for Google's sign-in page; Google comes back to the
//   app's address with the answer in the fragment (`#access_token=…&state=…` or
//   `#error=…&state=…`). finishSignIn() removes the answer from the address before it
//   looks at it, accepts it only with the `state` this tab is waiting for (once), and
//   keeps the token (about 1 hour) and its expiry in sessionStorage only — never in
//   localStorage, never in the log or an error message.
// - The file: one file, `setlist-sync.json`, in the app's hidden folder
//   (`appDataFolder`; the scope `drive.appdata` never reaches the user's other files).
//   Its revision is `<file id>:<Drive's version>`. Drive has no compare-and-swap, so
//   write() checks the version right before the upload (best effort; a lost race
//   loses nothing, sync-run.js). Drive allows two files of one name (two devices
//   creating it at once): read() uses the oldest, and write() deletes the others
//   after its upload, never before (a cancelled sync changes nothing in the cloud).
// - Every request: `cache: 'no-store'` (Drive can answer from a cache), the token in
//   the Authorization header; a failure becomes a SyncError (sync-error.js).
//
// The browser's parts (fetch, sessionStorage, the address) can be passed in, so unit
// tests run the connector without a browser and without Google.

import { syncError, syncErrorCode } from './sync-error.js';
import { getSyncState } from './sync-state.js';

const ID = 'google-drive';

// The OAuth client of the app's Google project (ADR P-0014): public by design — it
// shows in the sign-in address anyway; the protection is the addresses registered
// with it (ORIGINS). Whoever hosts the app elsewhere creates their own project and
// replaces it. No client secret is used or stored.
const CLIENT_ID = '243379092621-5mgfdj2dpk0baaqva2cei7vsujmnp6c2.apps.googleusercontent.com';

// The addresses of the app the client is registered for: prod first (named by the
// Sync section elsewhere), then the dev server (npm start) and the e2e tests'
// server, where Google is faked. Each is also a redirect address: `<origin>/`.
const ORIGINS = Object.freeze(['https://setlist.halitestudios.workers.dev', 'http://localhost:8080', 'http://localhost:4173']);

// Where the user removes the app's access (Disconnect does not revoke the token:
// Google's revoke endpoint has no CORS).
const ACCESS_PAGE = Object.freeze({ text: "your Google account's settings", url: 'https://myaccount.google.com/connections' });

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME = 'setlist-sync.json';

// Drive documents the simple and multipart upload up to 5 MB; a larger library
// needs a resumable upload (docs/plan/tech-debt.md).
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// A token is not used in its last minute: a sync should not start with it.
const TOKEN_MARGIN_MS = 60_000;

const TOKEN_KEY = 'setlist.sync.google-drive';
const PENDING_KEY = 'setlist.sync.google-drive.pending';

// Reasons of a 403 answer: the cloud is full, too many requests, the app has no access.
const FULL_REASONS = new Set(['storageQuotaExceeded', 'quotaExceeded']);
const DENIED_REASONS = new Set(['insufficientPermissions', 'insufficientFilePermissions', 'appNotAuthorizedToFile', 'forbidden', 'PERMISSION_DENIED']);

// An access token as RFC 6750 allows it (b64token), so it can go into a header as it is.
const TOKEN_PATTERN = /^[\w.~+/-]+=*$/;
const FILE_ID_PATTERN = /^[\w-]+$/;
const VERSION_PATTERN = /^\d+$/;

/**
 * What the connector uses of the browser; tests pass their own.
 * @typedef {object} GoogleDriveParts
 * @property {typeof fetch} fetch
 * @property {{ get(key: string): string | null, set(key: string, text: string): void, remove(key: string): void }} session
 *   this tab's storage (sessionStorage)
 * @property {() => string} origin the app's origin, e.g. location.origin
 * @property {(path: string) => void} replaceAddress replaces the address in the bar and
 *   the history (history.replaceState)
 * @property {(url: string) => void} leave leaves the page for this address
 * @property {() => number} now the clock, in milliseconds
 * @property {() => string} random a random text of letters, digits, '-' and '_'
 * @property {() => boolean} online
 * @property {() => Promise<string>} accountHint the account last connected with
 *   Google Drive ('' when none), so Google's sign-in needs no choice of account
 */

/**
 * The Google Drive connector, see the header.
 * @param {Partial<GoogleDriveParts>} [parts]
 * @returns {import('./connectors.js').SyncConnector}
 */
export function createGoogleDrive(parts = {}) {
  const browser = { ...BROWSER_PARTS, ...parts };
  const tokens = tokenStore(browser);
  const call = caller(browser, tokens);
  const files = driveFiles(browser, call);

  return Object.freeze({
    id: ID,
    name: 'Google Drive',
    origins: ORIGINS,
    accessPage: ACCESS_PAGE,

    async signIn() {
      const state = browser.random();
      browser.session.set(PENDING_KEY, state);
      const hint = await browser.accountHint();
      const query = new URLSearchParams({
        client_id: CLIENT_ID,
        redirect_uri: `${browser.origin()}/`,
        response_type: 'token',
        scope: SCOPE,
        state,
        ...(hint === '' ? {} : { login_hint: hint }),
      });
      browser.leave(`${AUTH_URL}?${query}`);
    },

    async finishSignIn(url) {
      const answer = signInAnswer(url);
      if (answer === null) return false;
      // First of all: the answer never stays in the address bar or the history.
      browser.replaceAddress(withoutFragment(url));
      const pending = browser.session.get(PENDING_KEY);
      browser.session.remove(PENDING_KEY); // an answer is accepted once
      if (pending === null || answer.get('state') !== pending) {
        throw syncError('sign-in-needed', 'Google Drive: a sign-in answer that this tab did not start');
      }
      tokens.save(checkedToken(answer, browser.now()));
      return true;
    },

    hasToken: () => tokens.read() !== null,

    async account() {
      const about = await jsonOf(await call(`${API}/about?fields=user(emailAddress)`));
      const email = about?.user?.emailAddress;
      return typeof email === 'string' ? email : '';
    },

    async signOut() {
      tokens.forget();
      browser.session.remove(PENDING_KEY);
    },

    async read() {
      const [file] = await files.list();
      if (file === undefined) return { text: null, revision: null };
      // A file deleted between the list and the download (404) is `unavailable`.
      const text = await textOf(await call(`${API}/files/${file.id}?alt=media`));
      return { text, revision: revisionOf(file) };
    },

    async write(text, revision) {
      if (new TextEncoder().encode(text).length > MAX_UPLOAD_BYTES) {
        throw syncError('too-big', `Google Drive: the sync file is larger than ${MAX_UPLOAD_BYTES} bytes`);
      }
      const found = await files.list();
      const [current, ...others] = found;
      if (revision === null ? current !== undefined : current === undefined || revisionOf(current) !== revision) {
        throw syncError('remote-changed', 'Google Drive: the sync file changed since it was read');
      }
      const written = current === undefined ? await files.create(text) : await files.update(current.id, text);
      await files.removeQuietly(others);
      return { revision: revisionOf(written) };
    },
  });
}

/**
 * The browser's parts, read when used (not when the module loads, which also happens
 * in unit tests without a browser).
 * @type {GoogleDriveParts}
 */
const BROWSER_PARTS = {
  fetch: (...args) => globalThis.fetch(...args),
  session: tabStorage(),
  origin: () => location.origin,
  replaceAddress: (path) => history.replaceState(null, '', path),
  leave: (url) => location.assign(url),
  now: () => Date.now(),
  random: () => {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  online: () => globalThis.navigator?.onLine !== false,
  accountHint: async () => {
    const state = await getSyncState();
    return state.provider === ID ? state.account : '';
  },
};

/**
 * This tab's sessionStorage. When the browser refuses it, the texts are kept in
 * memory while the page is open: a sign-in then cannot finish after the redirect
 * ("Sign-in did not finish"), and nothing else breaks.
 * @returns {GoogleDriveParts['session']}
 */
function tabStorage() {
  /** @type {Map<string, string>} */
  const memory = new Map();
  const refused = (error) => {
    if (error?.name !== 'SecurityError' && error?.name !== 'QuotaExceededError') throw error;
  };
  return {
    get(key) {
      if (memory.has(key)) return /** @type {string} */ (memory.get(key));
      try {
        return globalThis.sessionStorage?.getItem(key) ?? null;
      } catch (error) {
        refused(error);
        return null;
      }
    },
    set(key, text) {
      try {
        globalThis.sessionStorage.setItem(key, text);
        memory.delete(key);
      } catch (error) {
        refused(error);
        memory.set(key, text);
      }
    },
    remove(key) {
      memory.delete(key);
      try {
        globalThis.sessionStorage?.removeItem(key);
      } catch (error) {
        refused(error);
      }
    },
  };
}

/**
 * The token of this tab: kept with its expiry, read and checked each time.
 * @param {GoogleDriveParts} browser
 */
function tokenStore(browser) {
  return {
    /** @returns {string | null} a token that is still valid, or null */
    read() {
      const stored = browser.session.get(TOKEN_KEY);
      if (stored === null) return null;
      try {
        const { token, expiresAt } = JSON.parse(stored);
        const valid = typeof token === 'string' && TOKEN_PATTERN.test(token) && Number.isFinite(expiresAt);
        return valid && expiresAt - TOKEN_MARGIN_MS > browser.now() ? token : null;
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return null; // altered text: no token
      }
    },
    /** @param {{ token: string, expiresAt: number }} token */
    save(token) {
      browser.session.set(TOKEN_KEY, JSON.stringify(token));
    },
    forget() {
      browser.session.remove(TOKEN_KEY);
    },
  };
}

/**
 * The parameters of a sign-in answer in the address, or null when the address holds
 * none (e.g. `#/settings`, a route of the app).
 * @param {string} url
 * @returns {URLSearchParams | null}
 */
function signInAnswer(url) {
  const { hash } = new URL(url);
  if (hash === '' || hash.startsWith('#/')) return null;
  const params = new URLSearchParams(hash.slice(1));
  return ['state', 'access_token', 'error'].some((name) => params.has(name)) ? params : null;
}

/**
 * The path and query of an address, without its fragment.
 * @param {string} url
 * @returns {string}
 */
function withoutFragment(url) {
  const { pathname, search } = new URL(url);
  return `${pathname}${search}`;
}

/**
 * The token of an answer whose `state` matched; fails with `sign-in-cancelled` when
 * the user cancelled or did not allow the app's folder (Google lets the user untick
 * it), with `sign-in-needed` for any other answer.
 * @param {URLSearchParams} answer
 * @param {number} now
 * @returns {{ token: string, expiresAt: number }}
 */
function checkedToken(answer, now) {
  const error = answer.get('error');
  if (error === 'access_denied') throw syncError('sign-in-cancelled', 'Google Drive: the sign-in was cancelled');
  if (error !== null) throw syncError('sign-in-needed', `Google Drive: the sign-in answered ${/^[\w.-]{1,40}$/.test(error) ? error : 'an unknown error'}`);
  if (!(answer.get('scope') ?? '').split(' ').includes(SCOPE)) {
    throw syncError('sign-in-cancelled', 'Google Drive: access to the app folder was not allowed');
  }
  const token = answer.get('access_token') ?? '';
  const seconds = Number(answer.get('expires_in'));
  if (!TOKEN_PATTERN.test(token) || token.length > 4096 || answer.get('token_type')?.toLowerCase() !== 'bearer' || !Number.isInteger(seconds) || seconds <= 0) {
    throw syncError('sign-in-needed', 'Google Drive: the sign-in answer has no usable token');
  }
  return { token, expiresAt: now + seconds * 1000 };
}

/**
 * Makes the one function that sends a request to Drive: with the token, never from a
 * cache; an answer that is not OK becomes a SyncError.
 * @param {GoogleDriveParts} browser
 * @param {ReturnType<typeof tokenStore>} tokens
 * @returns {(url: string, init?: RequestInit, notFound?: import('./sync-error.js').SyncErrorCode) => Promise<Response>}
 *   `notFound`: the code of a 404 answer (`remote-changed` only where the contract allows it: a write)
 */
function caller(browser, tokens) {
  return async (url, init = {}, notFound = 'unavailable') => {
    const token = tokens.read();
    if (token === null) throw syncError('sign-in-needed', 'Google Drive: no valid sign-in in this tab');
    const what = `${init.method ?? 'GET'} ${new URL(url).pathname}`;
    let response;
    try {
      response = await browser.fetch(url, { ...init, cache: 'no-store', headers: { ...init.headers, Authorization: `Bearer ${token}` } });
    } catch (error) {
      throw syncError(browser.online() ? 'unavailable' : 'offline', `Google Drive: ${what} failed`, { cause: error });
    }
    if (response.ok) return response;
    if (response.status === 401) tokens.forget(); // expired or taken back: sign in again
    const reason = await reasonOf(response);
    throw syncError(response.status === 404 ? notFound : failureCode(response.status, reason), `Google Drive: ${what} answered ${response.status} ${reason}`.trim());
  };
}

/**
 * Why Drive refused a request, as a SyncError code.
 * @param {number} status
 * @param {string} reason the reason Drive gave (reasonOf)
 * @returns {import('./sync-error.js').SyncErrorCode}
 */
function failureCode(status, reason) {
  if (status === 401) return 'sign-in-needed';
  if (status === 413) return 'too-big';
  if (status !== 403) return 'unavailable';
  if (FULL_REASONS.has(reason)) return 'cloud-full';
  return DENIED_REASONS.has(reason) ? 'denied' : 'unavailable';
}

/**
 * The reason Drive gives in an error answer, '' when there is none.
 * @param {Response} response
 * @returns {Promise<string>}
 */
async function reasonOf(response) {
  try {
    const { error } = await response.json();
    const reason = error?.errors?.[0]?.reason ?? error?.status;
    return typeof reason === 'string' && /^\w{1,60}$/.test(reason) ? reason : '';
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof TypeError)) throw error;
    return ''; // not JSON, or the body was cut off
  }
}

/**
 * The body of an answer read as JSON; a body that is not JSON or is cut off fails
 * with `unavailable`.
 * @param {Response} response
 * @returns {Promise<any>}
 */
async function jsonOf(response) {
  try {
    return await response.json();
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof TypeError)) throw error;
    throw syncError('unavailable', 'Google Drive: an answer could not be read', { cause: error });
  }
}

/**
 * The body of an answer read as text; a body cut off fails with `unavailable`.
 * @param {Response} response
 * @returns {Promise<string>}
 */
async function textOf(response) {
  try {
    return await response.text();
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    throw syncError('unavailable', 'Google Drive: the sync file could not be downloaded', { cause: error });
  }
}

/**
 * The sync files in the app's folder and the requests that change them.
 * @param {GoogleDriveParts} browser
 * @param {ReturnType<typeof caller>} call
 */
function driveFiles(browser, call) {
  return {
    /**
     * Every sync file, the oldest first.
     * @returns {Promise<DriveFile[]>}
     */
    async list() {
      const query = new URLSearchParams({
        spaces: 'appDataFolder',
        q: `name = '${FILE_NAME}' and trashed = false`,
        fields: 'files(id,version,createdTime)',
        orderBy: 'createdTime',
        pageSize: '100',
      });
      const listed = await jsonOf(await call(`${API}/files?${query}`));
      if (!Array.isArray(listed?.files)) throw syncError('unavailable', 'Google Drive: the list of files could not be read');
      const found = listed.files.map(checkedFile);
      return found.sort((a, b) => a.createdTime.localeCompare(b.createdTime) || a.id.localeCompare(b.id));
    },

    /**
     * Creates the sync file with its content in one request (multipart), so no device
     * ever reads it empty.
     * @param {string} text
     * @returns {Promise<DriveFile>}
     */
    async create(text) {
      const boundary = `setlist-${browser.random()}`;
      const metadata = JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'], mimeType: 'application/json' });
      const body = [`--${boundary}`, 'Content-Type: application/json; charset=UTF-8', '', metadata,
        `--${boundary}`, 'Content-Type: application/json', '', text, `--${boundary}--`, ''].join('\r\n');
      const headers = { 'Content-Type': `multipart/related; boundary=${boundary}` };
      const created = await call(`${UPLOAD_API}/files?uploadType=multipart&fields=id,version,createdTime`, { method: 'POST', headers, body });
      return checkedFile(await jsonOf(created));
    },

    /**
     * Replaces the content of the sync file.
     * @param {string} id
     * @param {string} text
     * @returns {Promise<DriveFile>}
     */
    async update(id, text) {
      const headers = { 'Content-Type': 'application/json' };
      const updated = await call(`${UPLOAD_API}/files/${id}?uploadType=media&fields=id,version,createdTime`, { method: 'PATCH', headers, body: text }, 'remote-changed'); // deleted meanwhile
      return checkedFile(await jsonOf(updated));
    },

    /**
     * Deletes the newer copies of the sync file. A copy that cannot be deleted now
     * stays until the next write; the sync itself has finished.
     * @param {DriveFile[]} others
     * @returns {Promise<void>}
     */
    async removeQuietly(others) {
      for (const file of others) {
        try {
          await call(`${API}/files/${file.id}`, { method: 'DELETE' });
        } catch (error) {
          if (syncErrorCode(error) === null) throw error;
        }
      }
    },
  };
}

/**
 * @typedef {{ id: string, version: string, createdTime: string }} DriveFile
 */

/**
 * A file as Drive describes it, checked: its id goes into addresses.
 * @param {unknown} file
 * @returns {DriveFile}
 */
function checkedFile(file) {
  const { id, version, createdTime } = /** @type {Record<string, unknown>} */ (file ?? {});
  if (typeof id !== 'string' || !FILE_ID_PATTERN.test(id) || typeof version !== 'string' || !VERSION_PATTERN.test(version)) {
    throw syncError('unavailable', 'Google Drive: a file could not be read from the answer');
  }
  return { id, version, createdTime: typeof createdTime === 'string' ? createdTime : '' };
}

/**
 * The opaque revision of the connector contract.
 * @param {DriveFile} file
 * @returns {string}
 */
function revisionOf(file) {
  return `${file.id}:${file.version}`;
}

/** The connector of the app's registry (connectors.js). */
export const GOOGLE_DRIVE = createGoogleDrive();
