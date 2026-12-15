// The song search (product spec songs.md, "Search"; setlists.md, "Choose songs"):
// the query object, matchesSong, searchSongs and foldText of domain/song-search.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_QUERY, foldText, matchRange, matchesSong, searchSongs } from '../../../app/src/domain/song-search.js';

const song = (title, artist = '', key = '', id = title) => ({ id, title, artist, key, text: '' });
const titles = (songs) => songs.map((s) => s.title);
const query = (text) => ({ text });

test('foldText lowercases and removes accents', () => {
  assert.equal(foldText('Pieseň Ľudová ČAJ'), 'piesen ludova caj');
});

// Rule (Search): title or artist contains the text, ignoring case, accents and surrounding spaces.
test('search matches title and artist, ignoring case, accents and spaces', () => {
  const songs = [song('Pieseň o láske', 'Ľudová', 'D'), song('Greensleeves', 'Traditional', 'Em')];
  assert.deepEqual(titles(searchSongs(songs, query('piesen'))), ['Pieseň o láske']);
  assert.deepEqual(titles(searchSongs(songs, query('  LUDOV '))), ['Pieseň o láske']);
  assert.deepEqual(titles(searchSongs(songs, query('trad'))), ['Greensleeves']);
  assert.deepEqual(searchSongs(songs, query('xyz')), []);
});

// Rule (Search): the key is not searched (`G` must not find every song with a g in its title).
test('search does not look into the key', () => {
  const songs = [song('Greensleeves', 'Traditional', 'Em'), song('Rising Sun', 'Traditional', 'Am')];
  assert.deepEqual(searchSongs(songs, query('Em')), []);
  assert.deepEqual(titles(searchSongs(songs, query('am'))), []);
  assert.equal(matchesSong(songs[0], query('em')), false);
});

// Rule (Search): clearing the field shows all songs again.
test('an empty or blank query returns all songs', () => {
  const songs = [song('A'), song('B')];
  assert.deepEqual(searchSongs(songs, EMPTY_QUERY), songs);
  assert.deepEqual(searchSongs(songs, query('   ')), songs);
});

test('search keeps the given order and leaves the input alone', () => {
  const songs = [song('Zima', 'Am'), song('Ábel', 'Am'), song('Cesta', 'G')];
  const input = [...songs];
  assert.deepEqual(titles(searchSongs(songs, query('am'))), ['Zima', 'Ábel']);
  assert.deepEqual(songs, input);
});

// Notes (setlists.md): one rule for every place that searches songs.
test('matchesSong follows the same rule as searchSongs', () => {
  const s = song('Pieseň o láske', 'Ľudová', 'D');
  assert.equal(matchesSong(s, query('LASKE')), true);
  assert.equal(matchesSong(s, query(' d ')), true);
  assert.equal(matchesSong(s, query('xyz')), false);
  assert.equal(matchesSong(s, EMPTY_QUERY), true);
});

test('the empty query cannot be changed', () => {
  assert.ok(Object.isFrozen(EMPTY_QUERY));
  assert.equal(EMPTY_QUERY.text, '');
});

// Rule (Search, T-150): the place of the first match, as indexes into the original text,
// by the search's rule (case, accents and spaces around the text ignored).
test('matchRange finds the first match in the original text', () => {
  assert.deepEqual(matchRange('Tichá noc', query('a n')), { start: 4, end: 7 });
  assert.deepEqual(matchRange('Franz X. Gruber', query('  GRU ')), { start: 9, end: 12 });
  assert.deepEqual(matchRange('Pieseň', query('piesen')), { start: 0, end: 6 });
  assert.deepEqual(matchRange('Tánc', query('an')), { start: 1, end: 4 }, 'a separate accent mark stays with its letter');
  assert.deepEqual(matchRange('Cafe\u0301 noir', query('cafe')), { start: 0, end: 5 }, 'a separate accent mark after the match stays inside it');
  assert.deepEqual(matchRange('🎸 Gig', query('gig')), { start: 3, end: 6 }, 'characters outside the basic plane count as two');
  assert.equal(matchRange('Greensleeves', query('xyz')), null);
  assert.equal(matchRange('Greensleeves', query('  ')), null);
});
