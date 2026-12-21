// Runs the live room's server in Cloudflare's own runtime (workerd) for tests
// (ADR P-0016, T-201): Miniflare starts the Worker with its Durable Objects, SQLite
// storage, WebSockets and alarms, and a test calls it over HTTP. Tests of pure
// modules need none of this: they stay in tests/worker/unit with Node's own Request.
//
// The Worker's settings come from wrangler.jsonc, the one source of truth: its
// compatibility date and its Durable Object bindings (`durable_objects.bindings`).
// Every Durable Object gets SQLite storage, as the server uses (P-0016). Storage
// lives in memory: each server starts empty and is gone after `dispose()`. A test may
// run SQL in an object (`sqlOf`), as Data Studio does, to fill a table up to a limit.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare } from 'miniflare';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

/** The address a test calls; Miniflare ignores the host. */
export const ORIGIN = 'https://setlist.test';

let calls = 0;
/**
 * A caller's address of its own (the header Cloudflare sets, address.js), so a test that
 * is not about the limits per address never reaches one (T-210).
 * @returns {string} an IPv4 address of 10.0.0.0/8
 */
export function freshAddress() {
  calls += 1;
  return `10.${(calls >> 16) & 255}.${(calls >> 8) & 255}.${calls & 255}`;
}

/**
 * The options of a call with the caller's address: the test's own header, else a fresh one.
 * @param {RequestInit} [init]
 * @returns {RequestInit}
 */
function withAddress(init = {}) {
  const headers = new Headers(init.headers);
  if (!headers.has('cf-connecting-ip')) headers.set('cf-connecting-ip', freshAddress());
  return { ...init, headers };
}

/**
 * Reads wrangler.jsonc: JSON with whole-line `//` comments.
 * @returns {object}
 */
export function readWranglerConfig() {
  const text = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8');
  return JSON.parse(text.split('\n').filter((line) => !line.trimStart().startsWith('//')).join('\n'));
}

/**
 * Every JavaScript module under the folders, keyed by its path relative to `base`.
 * @param {string} base
 * @param {string[]} dirs folders under `base`
 * @returns {Record<string, { type: 'esm', contents: string }>}
 */
function modulesOf(base, dirs) {
  const modules = {};
  for (const dir of dirs) {
    for (const entry of readdirSync(join(base, dir), { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
      const path = join(entry.parentPath, entry.name);
      modules[relative(base, path).split('\\').join('/')] = { type: 'esm', contents: readFileSync(path, 'utf8') };
    }
  }
  return modules;
}

/**
 * The server's own modules: worker/src and the app's pure domain layer, which the
 * server imports (room-file.js checks an upload with the app's code of the import).
 */
const SERVER_DIRS = ['worker/src', 'app/src/domain'];

/**
 * Starts a Worker in workerd. Without options it is the server itself (worker/src and
 * the app's domain layer, the bindings of wrangler.jsonc); a test of the tooling passes its own folder.
 * @param {object} [options]
 * @param {string} [options.dir] the folder of the Worker's modules, from the repository's root
 * @param {string} [options.main] the entry module, relative to `dir`
 * @param {Record<string, string>} [options.durableObjects] binding name → class name
 * @param {Record<string, string>} [options.secrets] secrets of the Worker, e.g. `ADMIN_TOKEN`
 * @returns {Promise<{ fetch: (path: string, init?: RequestInit) => Promise<Response>, sqlOf: (className: string, object: string | { id: string }, query: string, ...values: unknown[]) => Promise<object[]>, miniflare: Miniflare, dispose: () => Promise<void> }>}
 */
export async function startServer(options = {}) {
  const config = readWranglerConfig();
  // A test of the tooling runs its own folder alone; the server runs from the repository's
  // root, so its imports of the domain layer (`../../app/src/domain/…`) resolve.
  const base = options.dir ? join(ROOT, options.dir) : ROOT;
  const modules = options.dir ? modulesOf(base, ['.']) : modulesOf(base, SERVER_DIRS);
  const main = options.main ?? config.main;
  const bindings = options.durableObjects
    ?? Object.fromEntries((config.durable_objects?.bindings ?? []).map((binding) => [binding.name, binding.class_name]));
  const name = config.name;
  const settings = {
    // A test may read and change a Durable Object's tables directly, as Data Studio does
    // (`miniflare.unsafeGetDurableObjectStorage`), e.g. to fill them up to a limit.
    unsafeInspectDurableObjects: true,
    workers: [{
      config: {
        name,
        compatibilityDate: config.compatibility_date,
        compatibilityFlags: config.compatibility_flags,
        manifest: { mainModule: main, modules },
        env: {
          ...Object.fromEntries(Object.entries(bindings).map(([binding, className]) => [binding, { type: 'durable-object', worker: name, exportName: className }])),
          // The rate limits of wrangler.jsonc (`ratelimits`, e.g. the admin area's).
          ...Object.fromEntries((options.dir ? [] : config.ratelimits ?? []).map(({ name: binding, namespace_id: namespace, simple }) => [binding, { type: 'rate-limit', namespace, simple: { period: 60, ...simple } }])),
          // A secret is a text binding here; Cloudflare gives it to the Worker the same way.
          ...Object.fromEntries(Object.entries(options.secrets ?? {}).map(([binding, value]) => [binding, { type: 'text', value }])),
        },
        exports: Object.fromEntries(Object.values(bindings).map((className) => [className, { type: 'durable-object', storage: 'sqlite' }])),
      },
    }],
  };
  const miniflare = new Miniflare(settings);
  await miniflare.ready;
  return {
    miniflare,
    /** Calls the server; each call comes from an address of its own unless `init` sets `cf-connecting-ip`. */
    fetch: (path, init) => miniflare.dispatchFetch(ORIGIN + path, withAddress(init)),
    /** Runs SQL in the Durable Object of a class, by its name or `{ id }` (a room has no name); returns all rows. */
    sqlOf: async (className, object, query, ...values) => (await miniflare.unsafeGetDurableObjectStorage(name, className, typeof object === 'string' ? { name: object } : object)).exec(query, ...values),
    /** Restarts the runtime with the same settings: every object is rebuilt, its storage stays. */
    restart: () => miniflare.setOptions(settings),
    dispose: () => miniflare.dispose(),
  };
}
