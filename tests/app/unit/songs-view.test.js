// Songs screen (product spec songs.md, Song list; play-mode.md, Start and "UX and
// visual design", Songs screen): the pure markup of the page header's Play button —
// before the Add button, linking to play mode of the shown list at its first song
// with the search text, and missing while the shown list is empty.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { songsPlay, songsView } from '../../../app/src/ui/views/songs-view.js';

const song = (id, title) => ({ id, title, artist: '', key: '', body: '', format: 'plain', ...times });
const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };
const songs = [song('a/1', 'Amazing Grace'), song('g', 'Greensleeves')];

// Rule (Start): the Play button starts play mode at the first song of the list as shown.
test('the Play button comes before the Add button and plays all songs from the first', () => {
  const markup = String(songsView({ songs, shown: songs, query: { text: '' }, version: null }));
  assert.match(markup, /<a class="songs-play-button" href="#\/play\/songs\/a%2F1" aria-label="Play songs"\s+title="Play songs"><svg[^>]*aria-hidden="true"/);
  assert.ok(markup.indexOf('songs-play-button') < markup.indexOf('class="add-button"'));
  assert.match(markup, /<div class="page-header__buttons">\s*<span id="songs-play">/);
});

// Rule (Start): with a search text, the matching songs in the list's order, from the first.
test('with a search text the Play button plays the matching songs with that text', () => {
  assert.match(String(songsPlay([songs[1]], { text: 'green "x"' })), /href="#\/play\/songs\/g\?q=green%20%22x%22"/);
});

// Rule (Start): no Play button while the shown list is empty.
test('no Play button while the shown list is empty', () => {
  assert.equal(String(songsPlay([], { text: 'zzz' })), '');
  const noMatch = String(songsView({ songs, shown: [], query: { text: 'zzz' }, version: null }));
  const none = String(songsView({ songs: [], shown: [], query: { text: '' }, version: null }));
  for (const markup of [noMatch, none]) {
    assert.doesNotMatch(markup, /songs-play-button/);
    assert.match(markup, /class="add-button"/);
  }
});
