// The song search (product spec songs.md, "Search" and "Song tags"; setlists.md, "Choose
// songs"): the query object, matchesSong, searchSongs, isFiltered and foldText of
// domain/song-search.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_QUERY, foldText, isFiltered, matchRange, matchesSong, searchSongs } from '../../../app/src/domain/song-search.js';

const song = (title, artist = '', key = '', id = title) => ({ id, title, artist, key, text: '' });
const titles = (songs) => songs.map((s) => s.title);
const query = (text) => ({ text, tag: '' });

test('foldText lowercases and removes accents', () => {
  assert.equal(foldText('Pieseň Ľudová ČAJ'), 'piesen ludova caj');
});

// Rule (Search, M312): `ß` counts as `ss`, both ways; an umlaut as its base letter, not as `ue`.
test('search reads ß as ss and an umlaut as its base letter', () => {
  assert.equal(foldText('Straße GROẞ'), 'strasse gross');
  const songs = [song('Straße', 'Über'), song('Strasse')];
  assert.deepEqual(titles(searchSongs(songs, query('strasse'))), ['Straße', 'Strasse']);
  assert.deepEqual(titles(searchSongs(songs, query('straße'))), ['Straße', 'Strasse']);
  assert.deepEqual(titles(searchSongs(songs, query('uber'))), ['Straße']);
  assert.deepEqual(searchSongs(songs, query('ueber')), []);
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
  assert.equal(EMPTY_QUERY.tag, '');
});

// Song tags (M203): the songbook of the examples below.
const tagged = (title, tags, artist = 'Traditional') => ({ ...song(title, artist), tags });
const songbook = [
  tagged('A od Prešova', ['folk', 'Slovak']),
  tagged('Greensleeves', ['English', 'Folk']),
  tagged('Ľúbim ťa', ['ľudovky']),
  tagged('Tichá noc', ['Christmas', 'Slovak'], 'Franz X. Gruber'),
  song('Untagged'),
];

// Rule (Search by tag): a song also matches when one of its tags contains the text,
// by the same rules (letter case, accents, spaces around).
test('search matches the tags too', () => {
  assert.deepEqual(titles(searchSongs(songbook, query('CHRIST'))), ['Tichá noc']);
  assert.deepEqual(titles(searchSongs(songbook, query(' ludov '))), ['Ľúbim ťa']);
  assert.deepEqual(titles(searchSongs(songbook, query('olk'))), ['A od Prešova', 'Greensleeves']);
});

// Rule (Filter by a tag): only the songs with the tag show; every spelling of the
// same tag counts (the query holds the tag's key).
test('a tag filter shows the songs with that tag in any spelling', () => {
  assert.deepEqual(titles(searchSongs(songbook, { text: '', tag: 'folk' })), ['A od Prešova', 'Greensleeves']);
  assert.deepEqual(titles(searchSongs(songbook, { text: '', tag: 'ludovky' })), ['Ľúbim ťa']);
  assert.deepEqual(searchSongs(songbook, { text: '', tag: 'rock' }), []);
});

// Rule (Filter by a tag): the filter and the search text work together — the tag and the text.
test('the tag filter and the text work together', () => {
  assert.deepEqual(titles(searchSongs(songbook, { text: 'tich', tag: 'slovak' })), ['Tichá noc']);
  assert.deepEqual(titles(searchSongs(songbook, { text: 'green', tag: 'slovak' })), []);
  assert.deepEqual(titles(searchSongs(songbook, { text: 'gruber', tag: 'christmas' })), ['Tichá noc']);
  assert.equal(matchesSong(songbook[1], { text: 'sleeves', tag: 'folk' }), true);
  assert.equal(matchesSong(songbook[4], { text: '', tag: 'folk' }), false);
});

// Rule (Song list, Filter by a tag): the count reads "5 of 42" while a text or a tag narrows the list.
test('isFiltered tells when the text or the tag narrows the list', () => {
  assert.equal(isFiltered(EMPTY_QUERY), false);
  assert.equal(isFiltered({ text: '   ', tag: '' }), false);
  assert.equal(isFiltered({ text: 'a', tag: '' }), true);
  assert.equal(isFiltered({ text: '', tag: 'folk' }), true);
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
  assert.deepEqual(matchRange('Die Straße', query('strasse')), { start: 4, end: 10 }, 'ß is one letter of the text');
  assert.deepEqual(matchRange('Die Straße', query('stras')), { start: 4, end: 9 }, 'a match that ends inside ß takes the whole letter');
  assert.deepEqual(matchRange('Straße am See', query('see')), { start: 10, end: 13 }, 'the text after ß keeps its place');
  assert.deepEqual(matchRange('Strasse', query('straße')), { start: 0, end: 7 });
  assert.equal(matchRange('Greensleeves', query('xyz')), null);
  assert.equal(matchRange('Greensleeves', query('  ')), null);
});
