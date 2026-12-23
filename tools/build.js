// Build of the published folder for Cloudflare Workers (environments.md, M103):
// copies app/ into a new folder that `wrangler` uploads. One job: assemble the
// folder; it uploads nothing.
//
//   node tools/build.js prod <out>
//     app/ unchanged (the Worker's production, indexable by search engines) plus the
//     _headers file.
//   node tools/build.js preview <out> --commit <sha> --pr <number>
//     app/ with the commit appended to VERSION in sw.js (`2026.12.12.3+fd0240d`),
//     so every push to a pull request is a new version and the preview updates;
//     the strip `Preview - GitHub PR-<number>` at the top of every .html page (the
//     app and the pages of the user guide), a link to
//     the pull request, so a preview cannot be mistaken for prod; plus the _headers file of prod with noindex added.
//
// Cloudflare reads _headers and does not serve it. No file is added under the app's
// own paths, so the offline file list (FILES in sw.js) stays as it is.

import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { versionOf } from './check.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const APP_DIR = join(ROOT, 'app');
const USAGE = 'Usage: node tools/build.js prod <out>\n       node tools/build.js preview <out> --commit <sha> --pr <number>';

/**
 * The _headers file, for every file of the folder (ARCHITECTURE.md, Security): no page of
 * another site shows the app in a frame, and a browser never guesses the type of a file.
 * `frame-ancestors` is here because a policy in a <meta> tag cannot hold it; the rest of
 * the policy stays in the pages, and a browser applies both.
 */
export const HEADERS = "/*\n  Content-Security-Policy: frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n";

/** The line a preview adds to HEADERS: keeps search engines from listing any file of the folder. */
export const NOINDEX_HEADER = '  X-Robots-Tag: noindex\n';

/** The repository whose pull requests have previews; the strip links back to it. */
export const REPOSITORY = 'https://github.com/besnik/setlist';

/**
 * The strip of a preview (environments.md, "A preview is marked"): static HTML, the
 * first line of the page, so it scrolls away with it and covers nothing; one link to
 * the pull request, opened in a new tab so the preview stays open; its look in a
 * style attribute (the Content-Security-Policy allows inline styles, not scripts).
 * @param {number} pr the pull request's number
 * @returns {string} the strip's HTML
 */
export function previewStrip(pr) {
  const style = 'display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;'
    + 'background:#c62828;color:#fff;font:700 15px/1.2 var(--font-body,system-ui,sans-serif);'
    + 'letter-spacing:0.04em;text-align:center;text-decoration:underline;text-underline-offset:3px';
  return `<a class="preview-strip" href="${REPOSITORY}/pull/${pr}" target="_blank" rel="noopener" style="${style}">Preview - GitHub PR-${pr}</a>`;
}

/**
 * Puts the strip of a preview at the top of a page: right after its <body> tag, so it
 * fits every page (the app, the user guide), whatever the page holds.
 * @param {string} source content of an .html page
 * @param {number} pr the pull request's number
 * @returns {string} the edited page
 * @throws {Error} when the page has no <body> tag
 */
export function withPreviewStrip(source, pr) {
  const body = /^([ \t]*)(<body\b[^>]*>)/m;
  if (!body.test(source)) throw new Error('no <body> tag found.');
  return source.replace(body, (tag, indent, open) => `${indent}${open}\n${indent}  ${previewStrip(pr)}`);
}

/**
 * Reads the command line.
 * @param {string[]} args the arguments after the script's name
 * @returns {{ mode: 'prod' | 'preview', out: string, commit: string | null, pr: number | null }}
 * @throws {Error} with the usage when the arguments are wrong
 */
export function parseArgs(args) {
  const [mode, out, ...rest] = args;
  const flags = { commit: null, pr: null };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--commit' && mode === 'preview' && rest[i + 1]) flags.commit = rest[++i];
    else if (rest[i] === '--pr' && mode === 'preview' && rest[i + 1]) flags.pr = rest[++i];
    else throw new Error(`Unknown argument '${rest[i]}'.\n${USAGE}`);
  }
  if (!['prod', 'preview'].includes(mode) || !out || out.startsWith('--')) throw new Error(USAGE);
  if (mode === 'preview' && !/^[0-9a-f]{7,40}$/.test(flags.commit ?? '')) {
    throw new Error(`A preview needs --commit with the commit's hash (7 to 40 hex characters).\n${USAGE}`);
  }
  if (mode === 'preview' && !/^[1-9]\d{0,6}$/.test(flags.pr ?? '')) {
    throw new Error(`A preview needs --pr with the pull request's number.\n${USAGE}`);
  }
  return { mode, out, ...flags, pr: flags.pr === null ? null : Number(flags.pr) };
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
 * @param {{ mode: 'prod' | 'preview', out: string, commit: string | null, pr: number | null }} options
 * @param {string} [appDir] the app to copy (tests pass their own)
 * @throws {Error} when the folder exists already
 */
export function build({ mode, out, commit, pr }, appDir = APP_DIR) {
  if (existsSync(out)) throw new Error(`${out} exists already. Remove it first: the build starts from an empty folder.`);
  cpSync(appDir, out, { recursive: true });
  if (mode === 'preview') {
    const worker = join(out, 'sw.js');
    writeFileSync(worker, withCommitVersion(readFileSync(worker, 'utf8'), commit));
    const pages = readdirSync(out, { recursive: true }).filter((file) => String(file).endsWith('.html'));
    for (const file of pages) {
      const page = join(out, String(file));
      try {
        writeFileSync(page, withPreviewStrip(readFileSync(page, 'utf8'), pr));
      } catch (error) {
        throw new Error(`${file}: ${error.message}`, { cause: error });
      }
    }
  }
  writeFileSync(join(out, '_headers'), mode === 'preview' ? HEADERS + NOINDEX_HEADER : HEADERS);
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
