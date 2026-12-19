// Development server: serves the app (`app/`) at the root of its address, like
// Cloudflare Workers do (environments.md, Addresses), with correct content types and
// the same forms of a page's address (`/guide/`, `/guide` → `/guide/`, `/guide/sk`),
// so path and scope bugs show up locally. No caching, so a reload always shows
// the latest files.
//
// Usage: npm start            (port 8080, reachable from the home network)
//        PORT=4173 npm start

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const APP_DIR = join(ROOT, 'app');
const PORT = Number(process.env.PORT) || 8080;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Maps a URL path to a file inside app/, or returns null when it is outside. */
function fileFor(urlPath) {
  const file = resolve(APP_DIR, decodeURIComponent(urlPath.slice(1)));
  // Refuse `..` tricks: the file must stay inside app/.
  return file === APP_DIR || file.startsWith(APP_DIR + sep) ? file : null;
}

async function handle(req, res) {
  let pathname;
  try {
    ({ pathname } = new URL(req.url, 'http://localhost'));
  } catch (error) {
    if (!(error instanceof TypeError)) throw error; // TypeError: not a valid URL
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bad request');
    return;
  }

  try {
    let file = fileFor(pathname);
    // Like Cloudflare (and the service worker, app/sw.js): a page's address without
    // .html names that file ('/guide/sk' → guide/sk.html), unless a folder has the name.
    if (file && !extname(file) && !(await isFolder(file)) && (await isFile(`${file}.html`))) file = `${file}.html`;
    if (file && (await stat(file)).isDirectory()) {
      // Like static hosting: a folder without its trailing slash redirects to the
      // folder, so relative URLs on its page resolve inside it.
      if (!pathname.endsWith('/')) {
        res.writeHead(302, { Location: `${pathname}/` }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    // Like static hosting: a file name followed by a slash is not found.
    else if (pathname.endsWith('/')) file = null;
    if (!file) return notFound(res); // outside app/
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  } catch (error) {
    // Expected: no such file, or a broken escape (URIError) that names no file.
    if (NOT_FOUND.has(error?.code) || error instanceof URIError) return notFound(res);
    // A bug or a disk error: say so instead of hiding it behind "Not found".
    console.error(`Setlist dev server: ${pathname}:`, error);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Server error');
  }
}

/** Whether a path is a file; false when nothing is there. */
async function isFile(path) {
  return (await stat(path).catch(missing))?.isFile() ?? false;
}

/** Whether a path is a folder; false when nothing is there. */
async function isFolder(path) {
  return (await stat(path).catch(missing))?.isDirectory() ?? false;
}

/** Turns "nothing there" into null and lets every other error through. */
function missing(error) {
  if (NOT_FOUND.has(error?.code)) return null;
  throw error;
}

// Errors that mean the address names no file; ERR_INVALID_ARG_VALUE: a null byte
// (%00) in the path.
const NOT_FOUND = new Set(['ENOENT', 'ENOTDIR', 'EISDIR', 'ERR_INVALID_ARG_VALUE']);

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
}

createServer(handle).listen(PORT, () => {
  console.log(`Setlist dev server: http://localhost:${PORT}/`);
  // Addresses for trying the app on a phone in the same network.
  for (const addresses of Object.values(networkInterfaces())) {
    for (const { family, internal, address } of addresses ?? []) {
      if (family === 'IPv4' && !internal) console.log(`  on the network: http://${address}:${PORT}/`);
    }
  }
});
