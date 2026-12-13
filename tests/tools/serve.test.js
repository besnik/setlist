// Tests of the dev server (tools/serve.js): it serves app/ at the root of the address,
// like Cloudflare Workers (environments.md, Addresses), with correct content types
// (ADR P-0005), never serves files outside app/, and survives malformed requests.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { connect } from 'node:net';
import { once } from 'node:events';

const PORT = 4189;
const base = `http://localhost:${PORT}`;
let server;

before(async () => {
  server = spawn(process.execPath, ['tools/serve.js'], { env: { ...process.env, PORT: String(PORT) } });
  await once(server.stdout, 'data'); // the server prints its address once it listens
});

after(() => server.kill());

/** Sends a raw HTTP request line, so malformed targets reach the server unchanged. */
async function raw(target) {
  const socket = connect(PORT, 'localhost');
  await once(socket, 'connect');
  socket.end(`GET ${target} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n`);
  socket.on('error', () => {});
  socket.resume(); // drain the response, or 'close' never fires
  await once(socket, 'close');
}

// Rule: the app is served at the root with correct content types; a folder without
// its slash redirects to the folder; site/ is not served (GitHub Pages only).
test('serves the app at the root of the address', async () => {
  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /^text\/html/);
  assert.match(await page.text(), /<title>Setlist<\/title>/);
  const script = await fetch(`${base}/src/main.js`);
  assert.match(script.headers.get('content-type'), /^text\/javascript/);
  const folder = await fetch(`${base}/src`, { redirect: 'manual' });
  assert.equal(folder.status, 302);
  assert.equal(folder.headers.get('location'), '/src/');
  assert.equal((await fetch(`${base}/setlist/`)).status, 404);
});

// Rule: no file outside app/ is served, even with encoded `..` segments.
test('does not serve files outside app/', async () => {
  for (const path of [
    '/..%2fpackage.json', '/..%5cpackage.json', '/%2e%2e/package.json',
    '/src/..%2f..%2fpackage.json', '/%2e%2e/site/index.html', '/package.json',
  ]) {
    assert.equal((await fetch(`${base}${path}`)).status, 404, path);
  }
});

// Bug: a malformed request target (`new URL` throws outside the try/catch) crashed the server.
test('survives a malformed request target', async () => {
  await raw('http://[');
  await raw('/%E0%A4%A');
  assert.equal((await fetch(`${base}/`)).status, 200);
});

// Bug (T-031 QA): an address with an encoded null byte names no file, so it is "Not
// found" as before; the narrowed catch answered it with 500 and logged a stack trace.
test('an encoded null byte in the address is not found', async () => {
  assert.equal((await fetch(`${base}/%00`)).status, 404);
});
