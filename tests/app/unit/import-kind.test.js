// What a file chosen in Import file is, and the checks of a song text (product spec
// import-export.md, "Choosing the file" and "A song text", M202): domain/import-kind.js,
// with the bytes decoded as the device layer decodes them (ui/files.js decodeFile).
// The words of the messages: import-message.test.js; the flow into the New song form:
// import-song-text.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importKind, songTextError } from '../../../app/src/domain/import-kind.js';
import { decodeFile } from '../../../app/src/ui/files.js';

const bytes = (...parts) => new Uint8Array(parts.flatMap((part) => (typeof part === 'string' ? [...Buffer.from(part, 'utf8')] : part)));
const BOM = [0xef, 0xbb, 0xbf];
const SONG = '{title: Song}\n[G]La la [C]la\n';

// Rule: a name ending with .json, or a text that is JSON, is a Setlist file; otherwise a song text.
test('a .json name or a JSON text is a Setlist file, anything else a song text', () => {
  assert.equal(importKind('backup.json', SONG), 'setlist-file', 'a .json name wins over the content');
  assert.equal(importKind('BACKUP.JSON', SONG), 'setlist-file', 'letter case ignored');
  assert.equal(importKind('backup.json', '{"app": "setl'), 'setlist-file', 'a damaged backup stays a Setlist file');
  for (const json of ['{"app": "setlist"}', '[1, 2]', '42', '"text"', 'null', ' \n{}\n ']) {
    assert.equal(importKind('song.cho', json), 'setlist-file', json);
  }
  for (const name of ['song.cho', 'song.txt', 'song.json.txt', 'song', '']) {
    assert.equal(importKind(name, SONG), 'song-text', name);
  }
  assert.equal(importKind('song.txt', 'G C D\nLa la la'), 'song-text');
  assert.equal(importKind('song.txt', ''), 'song-text', 'an empty text is no JSON');
});

// Rule: the text is kept exactly as read, without the byte order mark.
test('a song text is kept as read, without the byte order mark', () => {
  const file = decodeFile(bytes(BOM, '{title: Šťastná pieseň}\r\n[Am]Ľa ľa\t \r\n'));
  assert.deepEqual(file, { text: '{title: Šťastná pieseň}\r\n[Am]Ľa ľa\t \r\n', utf8: true, zeroByte: false });
  assert.equal(songTextError(file), null);
});

// Rules: the messages of the spec's table, the first that applies.
test('a file with a zero byte is not a song text', () => {
  assert.deepEqual(songTextError(decodeFile(bytes([0x89], 'PNG', [0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]))), { code: 'not-text' });
  assert.deepEqual(songTextError(decodeFile(bytes('La la', [0x00], 'la'))), { code: 'not-text' }, 'also when the rest is UTF-8');
});

test('a text not in UTF-8 cannot be read', () => {
  // "Šťastná" in windows-1250
  const file = decodeFile(bytes([0x8a, 0x9d, 0x61, 0x73, 0x74, 0x6e, 0xe1]));
  assert.equal(file.utf8, false);
  assert.deepEqual(songTextError(file), { code: 'not-utf8' });
});

test('an empty text, or only spaces and line breaks, is empty', () => {
  for (const text of ['', ' ', '\n\r\n\t ', ' ']) {
    assert.deepEqual(songTextError(decodeFile(bytes(text))), { code: 'empty' }, JSON.stringify(text));
  }
  assert.deepEqual(songTextError(decodeFile(bytes(BOM))), { code: 'empty' }, 'only a byte order mark');
});

test('a text longer than 50 000 characters is too long, with its length', () => {
  assert.equal(songTextError(decodeFile(bytes('a'.repeat(50000)))), null, 'the maximum itself fits');
  assert.deepEqual(songTextError(decodeFile(bytes('a'.repeat(61200)))), { code: 'too-long', length: 61200 });
  // each line break counts once, as the Text field holds it
  assert.equal(songTextError(decodeFile(bytes('a\r\n'.repeat(25000)))), null);
  assert.deepEqual(songTextError(decodeFile(bytes('a\r\n'.repeat(25001)))), { code: 'too-long', length: 50002 });
});
