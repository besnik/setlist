// Reading an upload up to a limit (live-room.md, *Limits*; ADR P-0016): the body of a
// request up to its compressed limit, then gzip unpacked up to its unpacked limit.
// Both read the stream in pieces and stop as soon as a limit is passed, so a large body
// or a gzip bomb (a few KB that unpack to gigabytes) costs no more than the limit.
// Pure Web APIs (streams, `DecompressionStream`), so unit tests in Node run it too.

/**
 * The bytes read, or why they cannot be used: `too-big` past the limit, `bad-request`
 * when the bytes are no gzip or no UTF-8 text.
 * @typedef {{ ok: true, bytes: Uint8Array } | { ok: false, code: 'too-big' | 'bad-request' }} ReadBytes
 */

/**
 * Reads a stream to its end, or until it passes the limit (then it is cancelled).
 * @param {ReadableStream<Uint8Array>} stream
 * @param {number} maxBytes
 * @returns {Promise<ReadBytes>}
 */
async function readUpTo(stream, maxBytes) {
  const reader = stream.getReader();
  const pieces = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { ok: false, code: 'too-big' };
    }
    pieces.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const piece of pieces) {
    bytes.set(piece, offset);
    offset += piece.byteLength;
  }
  return { ok: true, bytes };
}

/**
 * The body of a request, at most `maxBytes`: a declared longer body is refused before
 * it is read, an undeclared one while it is read.
 * @param {Request} request
 * @param {number} maxBytes
 * @returns {Promise<ReadBytes>}
 */
export async function readBody(request, maxBytes) {
  const declared = request.headers.get('content-length');
  if (declared !== null && !(Number(declared) <= maxBytes)) return { ok: false, code: 'too-big' };
  if (request.body === null) return { ok: true, bytes: new Uint8Array(0) };
  return readUpTo(request.body, maxBytes);
}

/**
 * Unpacks gzip, at most `maxBytes` of the unpacked content.
 * @param {Uint8Array} bytes the gzip bytes
 * @param {number} maxBytes
 * @returns {Promise<ReadBytes>}
 */
export async function gunzip(bytes, maxBytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  try {
    return await readUpTo(stream, maxBytes);
  } catch (failure) {
    // The runtime (workerd, and Node in the tests) refuses bytes that are no gzip, or
    // end too early, with a TypeError of the stream: the client sent a bad body.
    if (failure instanceof TypeError) return { ok: false, code: 'bad-request' };
    throw failure;
  }
}

/**
 * Packs a text with gzip: what the server keeps and later sends (the setlist of a room).
 * @param {string} text
 * @returns {Promise<Uint8Array>}
 */
export async function gzip(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * UTF-8 bytes as text; null when they are not valid UTF-8.
 * @param {Uint8Array} bytes
 * @returns {string | null}
 */
export function utf8Text(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (failure) {
    if (failure instanceof TypeError) return null;
    throw failure;
  }
}
