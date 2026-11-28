// Router (product spec songs.md, "Song view (M3)", Routing; "Manage songs (M5)", Add):
// `#/song/<id>` is the Song view, `#/new` the form of a new song, anything else the
// Songs screen; ids are encoded in the address.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEW_SONG_HASH, routeOf, songHash } from '../../../app/src/ui/routes.js';

// Rule (Open and close): every song has its own address, #/song/<song id>.
test('a song address names the Song view of that song', () => {
  assert.deepEqual(routeOf('#/song/sample-amazing-grace'), { screen: 'song', id: 'sample-amazing-grace' });
});

test('any other address is the Songs screen', () => {
  for (const hash of ['', '#', '#/', '#/song/', '#/song', '#/songs/x', '#/song/a/b', '#other', '#/song/%E0']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// Routing: song ids in addresses are encoded, so ids created later stay safe.
test('ids with special characters survive the address', () => {
  for (const id of ['a b', 'a/b', 'č#?%&', 'x:y']) {
    const hash = songHash(id);
    assert.match(hash, /^#\/song\/[^/#?]+$/, id);
    assert.deepEqual(routeOf(hash), { screen: 'song', id });
  }
});

// Rule (Manage songs (M5), Add): the form of a new song has the address #/new.
test('#/new is the form of a new song', () => {
  assert.equal(NEW_SONG_HASH, '#/new');
  assert.deepEqual(routeOf('#/new'), { screen: 'new-song' });
  for (const hash of ['#/new/', '#/new/x', '#new', '#/New']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});
