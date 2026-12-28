// Router (product spec songs.md, "Song view (M003)", Routing; "Manage songs (M005)", Add,
// Edit): `#/song/<id>` is the Song view, `#/song/<id>/edit` its edit form, `#/new` the
// form of a new song, anything else the Songs screen; ids are encoded in the address.
// setlists.md, Navigation: `#/setlists` is the Setlists screen; Setlist: `#/setlist/<id>`
// is the screen of one setlist; Edit setlist: `#/setlist/<id>/edit` its Edit setlist screen.
// play-mode.md, The play queue: `#/play/setlist/<id>/<song id>` is play mode of a setlist.
// import-export.md, Export songs: `#/export` is the Export songs screen.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ABOUT_HASH, BAND_HASH, EXPORT_SETLISTS_HASH, EXPORT_SONGS_HASH, JOIN_HASH, NEW_SONG_HASH, SETLISTS_HASH, SETTINGS_HASH, SONGS_HASH, chooseSongsHash, closeTo, editSetlistHash, editSongHash, goneTo, joinHash, missingTo, playGuestHash, playRoomHash, playSetlistHash, roomHash, routeOf, setlistHash, songHash, startRoomHash } from '../../../app/src/ui/routes.js';

// Rule (Open and close): every song has its own address, #/song/<song id>.
test('a song address names the Song view of that song', () => {
  assert.deepEqual(routeOf('#/song/sample-amazing-grace'), { screen: 'song', id: 'sample-amazing-grace' });
});

test('any other address is the Songs screen', () => {
  for (const hash of ['', '#', '#/', '#/song/', '#/song', '#/songs/x', '#/song/a/b', '#other', '#/song/%E0']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// The song list is not played: an old song list play address shows the Songs screen.
test('a song list play address is the Songs screen', () => {
  for (const hash of ['#/play/songs/sample-greensleeves', '#/play/songs/x?q=grace']) {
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

// Rule (Manage songs (M005), Add): the form of a new song has the address #/new.
test('#/new is the form of a new song', () => {
  assert.equal(NEW_SONG_HASH, '#/new');
  assert.deepEqual(routeOf('#/new'), { screen: 'new-song' });
  for (const hash of ['#/new/', '#/new/x', '#new', '#/New']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Rule (Manage songs (M005), Edit): the edit form of a song has the address #/song/<song id>/edit.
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

// Rule (live-room.md, Band tab, M300): the Band screen has the address #/band.
test('#/band is the Band screen', () => {
  assert.equal(BAND_HASH, '#/band');
  assert.deepEqual(routeOf('#/band'), { screen: 'band' });
  for (const hash of ['#/band/', '#band', '#/Band']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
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

// Rule (live-room.md, Start a room): #/start-room, also with a setlist chosen, and
// #/room/<PIN>, the screen of a room this device leads; #/join (Join a room).
test('#/start-room and #/room/<PIN> are the leader\'s screens, #/join the member\'s', () => {
  assert.equal(startRoomHash(), '#/start-room');
  assert.deepEqual(routeOf('#/start-room'), { screen: 'start-room' });
  assert.deepEqual(routeOf(startRoomHash('a/1 ž')), { screen: 'start-room', id: 'a/1 ž' });
  assert.deepEqual(routeOf(roomHash('4821')), { screen: 'room', pin: '4821' });
  assert.deepEqual(routeOf(JOIN_HASH), { screen: 'join' });
  assert.deepEqual(routeOf(joinHash('4821')), { screen: 'join', pin: '4821' }, 'the link to join');
  for (const hash of ['#/join/', '#/join/482', '#/join/48210', '#/join/abcd', '#/join/4821/x', '#/join/%E0']) {
    assert.deepEqual(routeOf(hash), { screen: 'join' }, `${hash}: an empty form`);
  }
  for (const hash of ['#/joined', '#/start-room/', '#/start-room/a/b', '#/start-room/%E0', '#/room', '#/room/482', '#/room/48210', '#/room/abcd']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// Rule (live-room.md, Following in play mode): play mode of the guest setlist has the
// address #/play/guest/<song id>, the id encoded.
test('#/play/guest/<song id> is play mode of the guest setlist at that song', () => {
  for (const songId of ['sample-greensleeves', 'a/b', 'č#?%&']) {
    const hash = playGuestHash(songId);
    assert.match(hash, /^#\/play\/guest\/[^/#?]+$/, songId);
    assert.deepEqual(routeOf(hash), { screen: 'play-guest', songId }, hash);
  }
  for (const hash of ['#/play/guest', '#/play/guest/', '#/play/guest/x/y', '#/play/guest/%E0']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// Rule (live-room.md, Following in play mode): the leader plays a room at #/play/room/<PIN>/<song id>.
test('#/play/room/<PIN>/<song id> is play mode of a room this device leads', () => {
  assert.equal(playRoomHash('4821', 'a/b'), '#/play/room/4821/a%2Fb');
  assert.deepEqual(routeOf('#/play/room/4821/a%2Fb'), { screen: 'play-room', pin: '4821', songId: 'a/b' });
  for (const hash of ['#/play/room/4821', '#/play/room/482/a', '#/play/room/abcd/a', '#/play/room/4821/a/b', '#/play/room/4821/%E0']) {
    assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
  }
});

// Rule (import-export.md, Export songs): the Export songs screen has the address #/export.
test('#/export is the Export songs screen', () => {
  assert.equal(EXPORT_SONGS_HASH, '#/export');
  assert.deepEqual(routeOf('#/export'), { screen: 'export-songs' });
  for (const hash of ['#/export/', '#export', '#/Export']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Rule (import-export.md, Export setlists): the Export setlists screen has the address #/export-setlists.
test('#/export-setlists is the Export setlists screen', () => {
  assert.equal(EXPORT_SETLISTS_HASH, '#/export-setlists');
  assert.deepEqual(routeOf('#/export-setlists'), { screen: 'export-setlists' });
  for (const hash of ['#/export-setlists/', '#/export-setlist']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Rule (settings.md, Settings screen): the Settings screen has its own address, #/settings.
test('#/settings is the Settings screen', () => {
  assert.equal(SETTINGS_HASH, '#/settings');
  assert.deepEqual(routeOf('#/settings'), { screen: 'settings' });
  for (const hash of ['#/settings/', '#settings', '#/Settings', '#/setting']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Rule (settings.md, About and feedback, M101): the About screen has its own address, #/about.
test('#/about is the About screen', () => {
  assert.equal(ABOUT_HASH, '#/about');
  assert.deepEqual(routeOf('#/about'), { screen: 'about' });
  for (const hash of ['#/about/', '#about', '#/About']) assert.deepEqual(routeOf(hash), { screen: 'songs' }, hash);
});

// Where a screen closes to (e2e test audit Q3; songs.md "Song view (M003)" Open and
// close, "Manage songs (M005)" Edit and Add; setlists.md Setlist, Edit setlist, Choose
// songs; play-mode.md Close; import-export.md Export songs and Export setlists;
// settings.md Settings screen, About and feedback, and Reset data): back in the history when the screen was
// opened from the screen it closes to, else that screen in place of its address, so
// the app never leaves to the previous website. `null`: the app started with it (a
// direct address or a reload of it).
const BACK = { back: true };
const at = (hash) => ({ hash });

test('a screen closes back to where it was opened from, or by its address to its own place', () => {
  const song = { screen: 'song', id: 'a b' };
  const editSong = { screen: 'edit-song', id: 'a b' };
  const setlist = { screen: 'setlist', id: 's/1' };
  const editSetlist = { screen: 'edit-setlist', id: 's/1' };
  const chooseSongs = { screen: 'choose-songs', id: 's/1' };
  const play = { screen: 'play-setlist', id: 's/1', songId: 'a b' };
  const cases = [
    // route, from, target
    [song, 'songs', BACK],
    [song, 'setlist', BACK],
    [song, 'edit-song', BACK],
    [song, null, at('')],
    [editSong, 'song', BACK],
    [editSong, 'play-setlist', BACK],
    [editSong, null, at(songHash('a b'))],
    [{ screen: 'new-song' }, 'songs', BACK],
    [{ screen: 'new-song' }, null, at('')],
    [setlist, 'setlists', BACK],
    [setlist, 'play-setlist', at(SETLISTS_HASH)], // e.g. after play mode replaced its address
    [setlist, null, at(SETLISTS_HASH)],
    [editSetlist, 'setlist', BACK],
    [editSetlist, null, at(setlistHash('s/1'))],
    [chooseSongs, 'setlist', BACK],
    [chooseSongs, null, at(setlistHash('s/1'))],
    [play, 'setlist', BACK],
    [play, 'song', at(setlistHash('s/1'))],
    [play, null, at(setlistHash('s/1'))],
    [{ screen: 'play-guest', songId: 'a b' }, 'band', BACK],
    [{ screen: 'play-guest', songId: 'a b' }, null, at(BAND_HASH)],
    [{ screen: 'play-room', pin: '4821', songId: 'a' }, 'band', BACK],
    [{ screen: 'play-room', pin: '4821', songId: 'a' }, 'room', BACK],
    [{ screen: 'play-room', pin: '4821', songId: 'a' }, null, at(BAND_HASH)],
    [{ screen: 'start-room' }, 'band', BACK],
    [{ screen: 'start-room', id: 's/1' }, 'setlist', BACK],
    [{ screen: 'start-room', id: 's/1' }, null, at(BAND_HASH)],
    [{ screen: 'room', pin: '4821' }, 'band', BACK],
    [{ screen: 'join' }, 'band', BACK],
    [{ screen: 'join' }, null, at(BAND_HASH)],
    [{ screen: 'room', pin: '4821' }, 'setlist', at(BAND_HASH)],
    [{ screen: 'export-songs' }, 'songs', BACK],
    [{ screen: 'export-songs' }, null, at('')],
    [{ screen: 'export-setlists' }, 'setlists', BACK],
    [{ screen: 'export-setlists' }, null, at(SETLISTS_HASH)],
    [{ screen: 'settings' }, 'songs', BACK],
    [{ screen: 'settings' }, 'setlists', BACK],
    [{ screen: 'settings' }, 'band', BACK],
    [{ screen: 'settings' }, null, at(SONGS_HASH)],
    [{ screen: 'about' }, 'songs', BACK],
    [{ screen: 'about' }, 'setlists', BACK],
    [{ screen: 'about' }, 'band', BACK],
    [{ screen: 'about' }, null, at(SONGS_HASH)],
    [{ screen: 'songs' }, null, at('')], // no close: the Songs screen
  ];
  for (const [route, from, target] of cases) {
    assert.deepEqual(closeTo(route, from), target, `${route.screen} from ${from}`);
  }
});

test('a screen whose setlist is gone, or Settings after a reset, leaves for the Setlists or the Songs screen', () => {
  const cases = [
    // From the setlist, back to its entry, which then shows the Setlists screen.
    [{ screen: 'edit-setlist', id: 's' }, 'setlist', BACK],
    [{ screen: 'edit-setlist', id: 's' }, null, at(SETLISTS_HASH)],
    [{ screen: 'choose-songs', id: 's' }, 'setlist', BACK],
    [{ screen: 'choose-songs', id: 's' }, null, at(SETLISTS_HASH)],
    // Reset: back only to the Songs screen, which loads the fresh data.
    [{ screen: 'settings' }, 'songs', BACK],
    [{ screen: 'settings' }, 'setlists', at(SONGS_HASH)],
    [{ screen: 'settings' }, 'band', at(SONGS_HASH)],
    [{ screen: 'settings' }, null, at(SONGS_HASH)],
  ];
  for (const [route, from, target] of cases) {
    assert.deepEqual(goneTo(route, from), target, `${route.screen} from ${from}`);
  }
});

test('the address of a missing record shows the Setlists screen, the setlist or the Songs screen', () => {
  const cases = [
    [{ screen: 'setlist', id: 'gone' }, SETLISTS_HASH],
    [{ screen: 'edit-setlist', id: 'gone' }, SETLISTS_HASH],
    [{ screen: 'choose-songs', id: 'gone' }, SETLISTS_HASH],
    // A song not in the setlist (or an unknown setlist, which goes on to the Setlists screen).
    [{ screen: 'play-setlist', id: 's/1', songId: 'gone' }, setlistHash('s/1')],
    // No guest setlist, or a song that is not in it.
    [{ screen: 'play-guest', songId: 'gone' }, BAND_HASH],
    // A room this device does not lead, or one that ended.
    [{ screen: 'play-room', pin: '4821', songId: 'a' }, BAND_HASH],
    [{ screen: 'room', pin: '4821' }, BAND_HASH],
    [{ screen: 'song', id: 'gone' }, ''],
    [{ screen: 'edit-song', id: 'gone' }, ''],
  ];
  for (const [route, hash] of cases) {
    assert.equal(missingTo(route), hash, route.screen);
  }
});
