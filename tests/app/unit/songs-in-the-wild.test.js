// The corpus of songs from the wild (M202, T-161; product spec songs.md, "Songs from the
// wild"): every file of tests/app/fixtures/songs-in-the-wild/ is read with the app's own
// readers (tools/song-report.js) and its summary is compared with the one stored in
// summaries.json — today's results. A task that changes what the app makes of a shape
// changes the expectations it fixes: run `UPDATE_SONG_SUMMARIES=1 npm run test:unit`,
// then read the diff of summaries.json — it is the list of what the task changed.
//
// The corpus (CEO, 2026-12-16: at least 20 songs per language, chords kept, varied formats;
// no real song text, title, artist, source or link is stored):
// - en/ — the structure of songs from a public ChordPro archive (chords, directives and
//   layout as written), every word of titles, lyrics, comments and `#` lines replaced by a
//   dummy word of the same length, so each chord stays above the same syllable; five of the
//   twenty turned into chords over lyrics (.txt, .crd) with section labels.
// - cz/, sk/ — derived, not copied (no Czech or Slovak chord site could be read within its
//   rules): the structure of other songs of the archive written as such files look in
//   Central Europe — German notation, `Ref:` / `1.` labels, CRLF, dummy words with diacritics.
// - shapes/ — one invented file per shape of the M202 analysis, the shapes that already work
//   and the known limits (s23–s32 from the check with real files, T-168).
// .gitattributes stores these files as bytes (`-text`), so CRLF, lone CR and Windows-1250
// reach the test unchanged on every checkout.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { summarizeFolder } from '../../../tools/song-report.js';

const FOLDER = fileURLToPath(new URL('../fixtures/songs-in-the-wild/', import.meta.url));
const SUMMARIES = `${FOLDER}summaries.json`;
const actual = summarizeFolder(FOLDER);

if (process.env.UPDATE_SONG_SUMMARIES === '1') writeFileSync(SUMMARIES, `${JSON.stringify(actual, null, 2)}\n`);
const expected = JSON.parse(readFileSync(SUMMARIES, 'utf8'));

// Rule: the corpus holds at least 20 songs of each language (CEO, 2026-12-16), anonymised or invented.
test('the corpus has 20 songs or more in English, Czech and Slovak, and the shapes', () => {
  for (const folder of ['en', 'cz', 'sk']) {
    const count = Object.keys(actual).filter((name) => name.startsWith(`${folder}/`)).length;
    assert.ok(count >= 20, `${folder}/ has ${count} files`);
  }
  assert.ok(Object.keys(actual).some((name) => name.startsWith('shapes/')));
});

test('every file has its expected summary, and every summary its file', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(expected));
});

for (const [name, summary] of Object.entries(actual)) {
  test(`the app reads ${name} as expected`, () => {
    assert.deepEqual(summary, expected[name]);
  });
}
