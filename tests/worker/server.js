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

/**
 * Reads wrangler.jsonc: JSON with whole-line `//` comments.
 * @returns {object}
 */
export function readWranglerConfig() {
  const text = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8');
  return JSON.parse(text.split('\n').filter((line) => !line.trimStart().startsWith('//')).join('\n'));
}

/**
 * Every JavaScript module under a folder, keyed by its path relative to the folder.
 * @param {string} dir
 * @returns {Record<string, { type: 'esm', contents: string }>}
 */
function modulesOf(dir) {
  const modules = {};
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
    const path = join(entry.parentPath, entry.name);
    modules[relative(dir, path).split('\\').join('/')] = { type: 'esm', contents: readFileSync(path, 'utf8') };
  }
  return modules;
}

/**
 * Starts a Worker in workerd. Without options it is the server itself (worker/src,
 * the bindings of wrangler.jsonc); a test of the tooling passes its own folder.
 * @param {object} [options]
 * @param {string} [options.dir] the folder of the Worker's modules, from the repository's root
 * @param {string} [options.main] the entry module, relative to `dir`
 * @param {Record<string, string>} [options.durableObjects] binding name → class name
 * @returns {Promise<{ fetch: (path: string, init?: RequestInit) => Promise<Response>, sqlOf: (className: string, objectName: string, query: string, ...values: unknown[]) => Promise<object[]>, miniflare: Miniflare, dispose: () => Promise<void> }>}
 */
export async function startServer(options = {}) {
  const config = readWranglerConfig();
  const dir = join(ROOT, options.dir ?? 'worker/src');
  const main = options.main ?? relative(join(ROOT, 'worker/src'), join(ROOT, config.main)).split('\\').join('/');
  const bindings = options.durableObjects
    ?? Object.fromEntries((config.durable_objects?.bindings ?? []).map((binding) => [binding.name, binding.class_name]));
  const name = config.name;
  const miniflare = new Miniflare({
    // A test may read and change a Durable Object's tables directly, as Data Studio does
    // (`miniflare.unsafeGetDurableObjectStorage`), e.g. to fill them up to a limit.
    unsafeInspectDurableObjects: true,
    workers: [{
      config: {
        name,
        compatibilityDate: config.compatibility_date,
        compatibilityFlags: config.compatibility_flags,
        manifest: { mainModule: main, modules: modulesOf(dir) },
        env: Object.fromEntries(Object.entries(bindings).map(([binding, className]) => [binding, { type: 'durable-object', worker: name, exportName: className }])),
        exports: Object.fromEntries(Object.values(bindings).map((className) => [className, { type: 'durable-object', storage: 'sqlite' }])),
      },
    }],
  });
  await miniflare.ready;
  return {
    miniflare,
    fetch: (path, init) => miniflare.dispatchFetch(ORIGIN + path, init),
    /** Runs SQL in the Durable Object of a class with a name; returns all rows. */
    sqlOf: async (className, objectName, query, ...values) => (await miniflare.unsafeGetDurableObjectStorage(name, className, { name: objectName })).exec(query, ...values),
    dispose: () => miniflare.dispose(),
  };
}
