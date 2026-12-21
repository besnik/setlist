// Unit tests of reading an upload up to a limit (worker/src/upload.js; T-205): the body
// and its gzip stop at their limits, so a large body or a gzip bomb costs no more than
// the limit; bytes that are no gzip or no UTF-8 are a bad request.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzip, gzip, readBody, utf8Text } from '../../../worker/src/upload.js';

const post = (body) => new Request('https://setlist.example/api/room/create', { method: 'POST', body, duplex: 'half' });

/** A stream of `pieces` pieces of 1 KB that counts how many were read. */
function counted(pieces) {
  const stream = { read: 0 };
  stream.body = new ReadableStream({
    pull(controller) {
      if (stream.read === pieces) controller.close();
      else { stream.read += 1; controller.enqueue(new Uint8Array(1024)); }
    },
  }, { highWaterMark: 0 }); // nothing is read before the reader asks
  return stream;
}

test('a body within its limit is read whole', async () => {
  const read = await readBody(post(new Uint8Array([1, 2, 3])), 3);
  assert.deepEqual(read, { ok: true, bytes: new Uint8Array([1, 2, 3]) });
  assert.deepEqual(await readBody(new Request('https://setlist.example/'), 3), { ok: true, bytes: new Uint8Array(0) });
});

test('a body that declares more than its limit is refused before it is read', async () => {
  const source = counted(100);
  // Node's Request sets its own length, so the runtime's request is stood in for.
  const request = /** @type {Request} */ ({ headers: new Headers({ 'content-length': '102400' }), body: source.body });
  const read = await readBody(request, 1024);
  assert.deepEqual(read, { ok: false, code: 'too-big' });
  assert.equal(source.read, 0);
});

test('a longer body without its length is read only up to its limit', async () => {
  const source = counted(1000);
  const read = await readBody(post(source.body), 4 * 1024);
  assert.deepEqual(read, { ok: false, code: 'too-big' });
  assert.ok(source.read <= 6, `read ${source.read} pieces`);
});

test('gzip is unpacked, and a gzip bomb stops at the limit', async () => {
  const text = 'Tichá noc, svätá noc';
  const unpacked = await gunzip(await gzip(text), 1024);
  assert.equal(unpacked.ok, true);
  assert.equal(utf8Text(unpacked.bytes), text);

  const bomb = await gzip('a'.repeat(50 * 1024 * 1024));
  assert.ok(bomb.byteLength < 100 * 1024);
  assert.deepEqual(await gunzip(bomb, 512 * 1024), { ok: false, code: 'too-big' });
});

test('bytes that are no gzip, or cut short, are a bad request', async () => {
  const whole = await gzip('Amazing grace');
  assert.deepEqual(await gunzip(new TextEncoder().encode('{"name":"plain JSON"}'), 1024), { ok: false, code: 'bad-request' });
  assert.deepEqual(await gunzip(whole.slice(0, whole.byteLength - 6), 1024), { ok: false, code: 'bad-request' });
  assert.deepEqual(await gunzip(new Uint8Array(0), 1024), { ok: false, code: 'bad-request' });
});

test('bytes that are no UTF-8 are no text', () => {
  assert.equal(utf8Text(new Uint8Array([0xc3, 0xa1])), 'á');
  assert.equal(utf8Text(new Uint8Array([0xff, 0xfe, 0x41])), null);
});
