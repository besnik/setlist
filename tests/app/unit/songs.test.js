// Song list order (product spec songs.md, "Song list"), the song count label,
// the sample songs from the repository and the song row markup.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { songCountLabel, sortSongs } from '../../../app/src/domain/songs.js';
import { getSong, listSongs } from '../../../app/src/data/song-repository.js';
import { songCount, songList } from '../../../app/src/ui/views/songs-view.js';

const song = (title, artist = '', key = '', id = title) => ({ id, title, artist, key, text: '' });
const titles = (songs) => songs.map((s) => s.title);

// Rule (Song list): sorted by title, ignoring letter case; accented letters sort with their base letter.
test('songs are sorted by title, ignoring case and accents', () => {
  const songs = [song('Cibuľa'), song('cesta'), song('Čaj'), song('Cabaret'), song('Ábel'), song('zima')];
  assert.deepEqual(titles(sortSongs(songs)), ['Ábel', 'Cabaret', 'Čaj', 'cesta', 'Cibuľa', 'zima']);
});

// Rule (Notes): the order does not depend on the input order; the input is not changed.
test('sorting is stable and leaves the input alone', () => {
  const a = song('Same', 'B', '', '1');
  const b = song('Same', 'A', '', '2');
  const input = [a, b];
  assert.deepEqual(sortSongs(input), [b, a]);
  assert.deepEqual(sortSongs([b, a]), [b, a]);
  assert.deepEqual(input, [a, b]);
});

// Rule (Song list): the heading shows "5 songs", singular "1 song".
test('the count label is singular for one song', () => {
  assert.equal(songCountLabel(0), '0 songs');
  assert.equal(songCountLabel(1), '1 song');
  assert.equal(songCountLabel(5), '5 songs');
});

// Rule (Sample songs): the public-domain songs with chords, artist "Traditional".
// Rule (Saved on the device): without storage (Node has no IndexedDB, like a browser
// that refuses it) the repository reads the sample songs from memory.
test('without storage the repository returns the eleven sample songs', async () => {
  const { songs, skipped } = await listSongs();
  assert.equal(skipped, 0);
  assert.deepEqual(
    songs.map((s) => [s.title, s.key, s.artist]).sort(),
    [
      ['A od Prešova', 'G', 'Traditional'],
      ['Amazing Grace', 'G', 'Traditional'],
      ['Greensleeves', 'Em', 'Traditional'],
      ['House of the Rising Sun', 'Am', 'Traditional'],
      ['Narodil se Kristus Pán', 'C', 'Traditional'],
      ['Oh! Susanna', 'G', 'Stephen Foster'],
      ['Shenandoah', 'G', 'Traditional'],
      ['Tancuj, tancuj, vykrúcaj', 'D', 'Traditional'],
      ['Teče voda, teče', 'Am', 'Traditional'],
      ['Tichá noc', 'C', 'Franz X. Gruber, Joseph Mohr'],
      ['When the Saints Go Marching In', 'C', 'Traditional'],
    ],
  );
  for (const s of songs) assert.ok(s.id && s.text.length > 0, `${s.title} has an id and text`);
  songs[0].title = 'changed';
  assert.notEqual((await listSongs()).songs[0].title, 'changed', 'callers get copies');
});

// Rule (Song list): the artist reads "Unknown artist" when empty; without a key the row has no chip.
// Song data is escaped (ADR P-0004).
test('a row without artist or key shows "Unknown artist" and no chip; song data is escaped', () => {
  const songs = [song('<b>Tom & Jerry</b>')];
  const markup = String(songList(songs, songs));
  assert.match(markup, /Unknown artist/);
  assert.doesNotMatch(markup, /key-chip/);
  assert.match(markup, /&lt;b&gt;Tom &amp; Jerry&lt;\/b&gt;/);
});

// Rules (Search; Manage songs, Delete; T-150): no match shows the searched text and
// Clear search; an empty songbook shows "No songs yet" with Import file and Add song
// instead, also while a search text is typed. The searched text is escaped.
test('the empty states: no match, and no songs at all', () => {
  const noMatch = String(songList([song('A')], [], undefined, { text: '  <x> ', tag: '' }));
  assert.match(noMatch, /<p class="empty-state__title">No songs match “&lt;x&gt;”<\/p>/);
  assert.match(noMatch, /<p class="empty-state__text">Search looks in titles, artists and tags\.<\/p>/);
  assert.match(noMatch, /data-action="clear-search">Clear search</);

  const empty = String(songList([], [], undefined, { text: 'abc', tag: '' }));
  assert.match(empty, /<p class="empty-state__title">No songs yet<\/p>/);
  assert.match(empty, /Add your first song, or import a file you exported before\./);
  assert.match(empty, /data-action="import-file">Import file</);
  assert.match(empty, /<a class="pill-button pill-button--accent" href="#\/new">Add song<\/a>/);
});

// Rule (Song tags, M203): with a tag filter on, no match names the text and the tag,
// as the filter row names it (the most used spelling); both escaped.
test('no match with a tag filter names the tag', () => {
  const tags = [{ tag: '<i>Folk</i>', key: '<i>folk</i>', count: 2 }];
  const noMatch = String(songList([song('A')], [], undefined, { text: ' zzz ', tag: '<i>folk</i>' }, tags));
  assert.match(noMatch, /<p class="empty-state__title">No songs match “zzz” in “&lt;i&gt;Folk&lt;\/i&gt;”<\/p>/);
  assert.match(noMatch, /data-action="clear-search">Clear search</);
});

// Rule (Song list, T-150): the count is the total, or "<shown> of <total>" while searching.
test('the count line: all songs, or how many match while searching', () => {
  const songs = [song('A'), song('B'), song('C')];
  assert.equal(songCount(songs, songs, { text: '', tag: '' }), '3 songs');
  assert.equal(songCount(songs, songs, { text: '   ', tag: '' }), '3 songs');
  assert.equal(songCount(songs, [songs[0]], { text: 'a', tag: '' }), '1 of 3');
  assert.equal(songCount([songs[0]], [songs[0]], { text: '', tag: '' }), '1 song');
  // Song tags (M203): a tag filter on counts as a search.
  assert.equal(songCount(songs, songs.slice(0, 2), { text: '', tag: 'folk' }), '2 of 3');
});

// Rule (Search, T-150): while searching, the first match in the title and the artist is
// marked; "Unknown artist" is never marked; the parts stay escaped.
test('rows mark where the search matches', () => {
  const songs = [{ ...song('Tichá noc'), artist: 'Gruber & Mohr' }, song('Ánanás <b>')];
  assert.match(String(songList(songs, songs, undefined, { text: ' A N ', tag: '' })), /Tich<mark class="song-row__match">á n<\/mark>oc/);
  assert.match(String(songList(songs, songs, undefined, { text: 'anana', tag: '' })), /<mark class="song-row__match">Ánaná<\/mark>s &lt;b&gt;/);
  assert.match(String(songList(songs, songs, undefined, { text: 'mohr', tag: '' })), /Gruber &amp; <mark class="song-row__match">Mohr<\/mark>/);
  assert.doesNotMatch(String(songList([song('X')], [song('X')], undefined, { text: 'unknown', tag: '' })), /<mark/);
  assert.doesNotMatch(String(songList(songs, songs)), /<mark/);
});

// Routing (Song view, M003): getSong returns a copy of one song, or null for an unknown id
// (here without storage, from the sample songs in memory).
test('getSong returns a copy of the song or null', async () => {
  const song = await getSong('sample-amazing-grace');
  assert.equal(song.title, 'Amazing Grace');
  song.title = 'changed';
  assert.equal((await getSong('sample-amazing-grace')).title, 'Amazing Grace', 'callers get copies');
  assert.equal(await getSong('no-such-song'), null);
});
