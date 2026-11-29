// Router (product spec songs.md, "Song view (M3)", Routing; "Manage songs (M5)", Add,
// Edit): `#/song/<id>` is the Song view, `#/song/<id>/edit` its edit form, `#/new` the
// form of a new song, anything else the Songs screen; ids are encoded in the address.
// setlists.md, Navigation: `#/setlists` is the Setlists screen; Setlist: `#/setlist/<id>`
// is the screen of one setlist; Edit setlist: `#/setlist/<id>/edit` its Edit setlist screen.
// play-mode.md, The play queue: `#/play/setlist/<id>/<song id>` is play mode of a setlist,
// `#/play/songs/<song id>` (with `?q=<text>` for a filtered list) play mode of the song list.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEW_SONG_HASH, SETLISTS_HASH, SONGS_HASH, chooseSongsHash, editSetlistHash, editSongHash, playSetlistHash, playSongsHash, routeOf, setlistHash, songHash } from '../../../app/src/ui/routes.js';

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

// Rule (Manage songs (M5), Edit): the edit form of a song has the address #/song/<song id>/edit.
test('#/song/<id>/edit is the edit form of that song', () => {
  assert.deepEqual(routeOf('#/song/sample-amazing-grace/edit'), { screen: 'edit-song', id: 'sample-amazing-grace' });
  for (const id of ['a b', 'a/b', 'č#?%&', 'edit']) {
    const hash = editSongHash(id);
    assert.equal(hash, `${songHash(id)}/edit`);
    assert.deepEqual(routeOf(hash), { screen: 'edit-song', id }, id);
  }
  for (const hash of ['#/song/x/edit/', '#/song/x/Edit', '#/song//edit', '#/song/x/edit/y', '#/song/%E0/edit']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// Rule (setlists.md, Navigation): the Setlists screen has the address #/setlists; the
// Songs tab links to #/, which shows the Songs screen like the start address.
test('#/setlists is the Setlists screen', () => {
  assert.equal(SETLISTS_HASH, '#/setlists');
  assert.deepEqual(routeOf('#/setlists'), { screen: 'setlists' });
  assert.deepEqual(routeOf(SONGS_HASH), { screen: 'songs' });
  for (const hash of ['#/setlists/', '#/setlist', '#setlists', '#/Setlists']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Rule (setlists.md, Setlist): a setlist has the address #/setlist/<setlist id>, its id encoded.
test('#/setlist/<id> is the screen of that setlist', () => {
  assert.deepEqual(routeOf('#/setlist/sample-setlist'), { screen: 'setlist', id: 'sample-setlist' });
  for (const id of ['a b', 'a/b', 'č#?%&', 'edit', '0f8c5a2e-1b7d-4e3a-9c6f-2d4b8e1a7c90']) {
    const hash = setlistHash(id);
    assert.match(hash, /^#\/setlist\/[^/#?]+$/, id);
    assert.deepEqual(routeOf(hash), { screen: 'setlist', id }, id);
  }
  for (const hash of ['#/setlist/', '#/setlist//', '#/setlist/x/', '#/setlist/x/y', '#/setlist/x/edit/', '#/setlist/x/Edit', '#/setlist/x/add/', '#/setlist/x/Add', '#/Setlist/x', '#/setlist/%E0', '#/setlist/%E0/edit']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// Rule (setlists.md, Edit setlist): the Edit setlist screen has the address
// #/setlist/<setlist id>/edit, its id encoded.
test('#/setlist/<id>/edit is the Edit setlist screen of that setlist', () => {
  assert.deepEqual(routeOf('#/setlist/sample-setlist/edit'), { screen: 'edit-setlist', id: 'sample-setlist' });
  for (const id of ['a b', 'a/b', 'č#?%&', 'edit', '0f8c5a2e-1b7d-4e3a-9c6f-2d4b8e1a7c90']) {
    const hash = editSetlistHash(id);
    assert.equal(hash, `${setlistHash(id)}/edit`, id);
    assert.deepEqual(routeOf(hash), { screen: 'edit-setlist', id }, id);
  }
  for (const hash of ['#/setlist//edit', '#/setlist/edit/']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Rule (setlists.md, Choose songs): the song picker has the address
// #/setlist/<setlist id>/add, its id encoded.
test('#/setlist/<id>/add is the song picker of that setlist', () => {
  assert.deepEqual(routeOf('#/setlist/sample-setlist/add'), { screen: 'choose-songs', id: 'sample-setlist' });
  for (const id of ['a b', 'a/b', 'č#?%&', 'add', '0f8c5a2e-1b7d-4e3a-9c6f-2d4b8e1a7c90']) {
    const hash = chooseSongsHash(id);
    assert.equal(hash, `${setlistHash(id)}/add`, id);
    assert.deepEqual(routeOf(hash), { screen: 'choose-songs', id }, id);
  }
  for (const hash of ['#/setlist//add', '#/setlist/add/', '#/setlist/%E0/add']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Rule (play-mode.md, The play queue): play mode of a setlist has the address
// #/play/setlist/<setlist id>/<song id>, both ids encoded.
test('#/play/setlist/<id>/<song id> is play mode of that setlist at that song', () => {
  assert.equal(playSetlistHash('friday', 'sample-greensleeves'), '#/play/setlist/friday/sample-greensleeves');
  assert.deepEqual(routeOf('#/play/setlist/friday/sample-greensleeves'), { screen: 'play-setlist', id: 'friday', songId: 'sample-greensleeves' });
  for (const [id, songId] of [['a b', 'a/b'], ['č#?%&', 'x:y'], ['play', 'edit']]) {
    const hash = playSetlistHash(id, songId);
    assert.match(hash, /^#\/play\/setlist\/[^/#?]+\/[^/#?]+$/, id);
    assert.deepEqual(routeOf(hash), { screen: 'play-setlist', id, songId }, hash);
  }
  for (const hash of ['#/play/setlist/x', '#/play/setlist/x/', '#/play/setlist//y', '#/play/setlist/x/y/z',
    '#/play/setlist/%E0/y', '#/play/setlist/x/%E0', '#/play', '#/Play/setlist/x/y']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// Rule (play-mode.md, The play queue): play mode of the song list has the address
// #/play/songs/<song id>, and #/play/songs/<song id>?q=<search text> for a filtered list,
// the id and the text encoded.
test('#/play/songs/<song id>?q=<text> is play mode of the song list at that song', () => {
  assert.equal(playSongsHash('sample-greensleeves', ''), '#/play/songs/sample-greensleeves');
  assert.deepEqual(routeOf('#/play/songs/sample-greensleeves'), { screen: 'play-songs', songId: 'sample-greensleeves', text: '' });
  assert.equal(playSongsHash('sample-greensleeves', 'grace'), '#/play/songs/sample-greensleeves?q=grace');
  assert.deepEqual(routeOf('#/play/songs/x?q=grace'), { screen: 'play-songs', songId: 'x', text: 'grace' });
  for (const [songId, text] of [['a b', 'a b'], ['č#?%&', 'č#?%&='], ['x:y', ' Pieseň '], ['songs', '?q=x']]) {
    const hash = playSongsHash(songId, text);
    assert.match(hash, /^#\/play\/songs\/[^/#?]+\?q=[^/#?&]+$/, songId);
    assert.deepEqual(routeOf(hash), { screen: 'play-songs', songId, text }, hash);
  }
  // A blank search matches every song: no `?q=`.
  for (const text of ['', ' ', '\t ']) assert.equal(playSongsHash('x', text), '#/play/songs/x', JSON.stringify(text));
  assert.deepEqual(routeOf('#/play/songs/x?q='), { screen: 'play-songs', songId: 'x', text: '' });
  for (const hash of ['#/play/songs', '#/play/songs/', '#/play/songs/x/y', '#/play/songs/%E0', '#/play/songs/x?q=%E0',
    '#/play/songs/x?p=y', '#/play/songs/x?q=a&b=c', '#/play/songs/x?q=a?q=b', '#/Play/songs/x']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});
