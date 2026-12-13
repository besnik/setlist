// Build of the published folder for Cloudflare Workers (environments.md, M103):
// copies app/ into a new folder that `wrangler` uploads. One job: assemble the
// folder; it uploads nothing.
//
//   node tools/build.js prod <out> [--noindex]
//     app/ unchanged; --noindex adds a _headers file that serves every file with
//     `X-Robots-Tag: noindex` (the Worker's production during the parallel run).
//   node tools/build.js preview <out> --commit <sha>
//     app/ with the commit appended to VERSION in sw.js (`2026.12.12.3+fd0240d`),
//     so every push to a pull request is a new version and the preview updates,
//     plus the _headers file with noindex. The marks of a preview come with T-131.
//
// Cloudflare reads _headers and does not serve it. No file is added under the app's
// own paths, so the offline file list (FILES in sw.js) stays as it is.

import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { versionOf } from './check.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const APP_DIR = join(ROOT, 'app');
const USAGE = 'Usage: node tools/build.js prod <out> [--noindex]\n       node tools/build.js preview <out> --commit <sha>';

/** The _headers file that keeps search engines from listing any file of the folder. */
export const NOINDEX_HEADERS = '/*\n  X-Robots-Tag: noindex\n';

/**
 * Reads the command line.
 * @param {string[]} args the arguments after the script's name
 * @returns {{ mode: 'prod' | 'preview', out: string, noindex: boolean, commit: string | null }}
 * @throws {Error} with the usage when the arguments are wrong
 */
export function parseArgs(args) {
  const [mode, out, ...rest] = args;
  const flags = { noindex: false, commit: null };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--noindex' && mode === 'prod') flags.noindex = true;
    else if (rest[i] === '--commit' && mode === 'preview' && rest[i + 1]) flags.commit = rest[++i];
    else throw new Error(`Unknown argument '${rest[i]}'.\n${USAGE}`);
  }
  if (!['prod', 'preview'].includes(mode) || !out || out.startsWith('--')) throw new Error(USAGE);
  if (mode === 'preview' && !/^[0-9a-f]{7,40}$/.test(flags.commit ?? '')) {
    throw new Error(`A preview needs --commit with the commit's hash (7 to 40 hex characters).\n${USAGE}`);
  }
  return { mode, out, ...flags };
}

/**
 * Appends the short commit to VERSION of the service worker.
 * @param {string} source content of app/sw.js
 * @param {string} commit the commit's hash
 * @returns {string} the edited source
 * @throws {Error} when sw.js has no VERSION
 */
export function withCommitVersion(source, commit) {
  const version = versionOf(source);
  if (!version) throw new Error("app/sw.js: no VERSION found (keep it as const VERSION = '…';).");
  const short = commit.slice(0, 7);
  return source.replace(/(\bconst\s+VERSION\s*=\s*)(['"])[^'"]+\2/, `$1$2${version}+${short}$2`);
}

/**
 * Assembles the published folder.
 * @param {{ mode: 'prod' | 'preview', out: string, noindex: boolean, commit: string | null }} options
 * @param {string} [appDir] the app to copy (tests pass their own)
 * @throws {Error} when the folder exists already
 */
export function build({ mode, out, noindex, commit }, appDir = APP_DIR) {
  if (existsSync(out)) throw new Error(`${out} exists already. Remove it first: the build starts from an empty folder.`);
  cpSync(appDir, out, { recursive: true });
  if (mode === 'preview') {
    const worker = join(out, 'sw.js');
    writeFileSync(worker, withCommitVersion(readFileSync(worker, 'utf8'), commit));
  }
  if (mode === 'preview' || noindex) writeFileSync(join(out, '_headers'), NOINDEX_HEADERS);
}

function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    build(options);
    console.log(`build: ${options.mode} → ${options.out}`);
  } catch (error) {
    console.error(`build: ${error.message}`);
    process.exit(1);
  }
}

// Run only when started as a script, not when imported by tests (see tools/check.js).
const isScript = resolve(process.argv[1] ?? '').toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isScript) main();
