// The import plan (product spec import-export.md, "Is it the same song?", "Keep both",
// "Replace mine", "Skip", "Setlists of the file"): matches a checked Setlist file
// against the songs and setlists on the device, and its songs with each other, and
// says what the import writes for the user's choice, what the conflict question shows
// and what the result counts. Pure logic, no browser APIs: the repository reads the
// device's data and saves the records; new ids and the time come from the caller.
//
// The steps:
// 1. Each song of the file gets its case (A–E, or the same content as an earlier song
//    of the file) and, when it is added as itself, its id.
// 2. Each setlist of the file gets its case. Its songs are compared after the songs
//    of the file are matched as if the conflicts were skipped, so the question and
//    the result do not depend on the choice.
// 3. The choice turns the cases into the records to write; the setlists of the file
//    then point to the songs wherever they ended up with that choice.
// 4. Numbered names (" (2)") are given last, when every other name of the import is
//    known.

import { changeTime } from './change-time.js';
import { songEntry } from './library-file.js';
import { foldText } from './song-search.js';
import { SONG_FIELD_LIMITS } from './song-fields.js';
import { SETLIST_LIMITS, sameSongs } from './setlists.js';

/** @typedef {import('./songs.js').Song} Song */
/** @typedef {import('./setlists.js').Setlist} Setlist */

/**
 * What to do with the conflicts of an import (the same for all of them).
 * @typedef {'keep-both' | 'replace' | 'skip'} ImportChoice
 */

/** @type {readonly ImportChoice[]} */
export const IMPORT_CHOICES = Object.freeze(['keep-both', 'replace', 'skip']);

/**
 * The device's data as the repository read it: the songs and setlists that are not
 * damaged, and the ids of every stored record, damaged ones too (a damaged stored
 * record is never written over).
 * @typedef {object} DeviceLibrary
 * @property {Song[]} songs
 * @property {Setlist[]} setlists
 * @property {string[]} songKeys
 * @property {string[]} setlistKeys
 */

/**
 * A line of the conflict question: a song or a setlist of the file that differs from
 * the device's.
 * @typedef {{ type: 'song', title: string, artist: string } | { type: 'setlist', name: string }} Conflict
 */

/** @typedef {{ songs: number, setlists: number }} Counts */

/**
 * The plan of one import.
 * @typedef {object} ImportPlan
 * @property {Conflict[]} conflicts in the order of the file, songs first; empty: no question
 * @property {{ songs: { new: number, already: number, differ: number }, setlists: { new: number, already: number, differ: number } }} summary
 *   the summary line of the question: what is new, already on the device, and in conflict
 * @property {{ songs: Song[], setlists: Setlist[] }} writes the records to save (each a whole record, put by its id)
 * @property {{ added: Counts, replaced: Counts, already: Counts, skipped: Counts, damaged: Counts }} result
 *   the numbers of the result message; `skipped` are conflicts left as they were (Skip)
 */

// Two songs have the same content when these fields are the same (a missing
// transposition is 0, a missing video empty, missing tags an empty list; the video and
// the tags as written, the tags sorted as they are kept); around the text,
// spaces and the kind of line breaks do not count. The private note counts too, but a
// song of the file without one says nothing about yours (a setlist from a live room never
// has the notes): then the note of the device's song does not count, and Replace mine keeps it.
const contentKey = (song) => JSON.stringify([
  song.title, song.artist, song.key, song.format, song.notation, song.transpose ?? 0, song.video ?? '', song.tags ?? [], song.text.replace(/\r\n|\r/g, '\n').trim(),
]);
const noteKey = (song) => JSON.stringify([contentKey(song), song.privateNote ?? '']);
const fileKeyOf = (fileSong) => (fileSong.privateNote === undefined ? contentKey : noteKey);
// The same name: the title and the artist, ignoring letter case and accents (as the search);
// also the Keep both of a sync (sync-merge.js).
export const songNameKey = (title, artist) => JSON.stringify([foldText(title), foldText(artist)]);
const setlistNameKey = (name) => foldText(name);

// The song edited last ("yours" among several with the same name); the id decides a tie,
// so the plan is the same on every run.
const editedLast = (a, b) => (b.updatedAt > a.updatedAt || (b.updatedAt === a.updatedAt && b.id > a.id) ? b : a);

/**
 * Shortens the text to at most `max` UTF-16 code units, without cutting a character
 * made of two units in half, and without spaces at the end.
 * @param {string} text
 * @param {number} max
 * @returns {string}
 */
function shorten(text, max) {
  if (text.length <= max) return text;
  let cut = text.slice(0, max);
  if (/[\uD800-\uDBFF]$/.test(cut)) cut = cut.slice(0, -1);
  return cut.trimEnd();
}

/**
 * The name with " (2)", or the first higher number whose name is not taken; the base
 * is shortened so the name stays within `max`.
 * @param {string} base
 * @param {number} max
 * @param {(name: string) => boolean} isTaken
 * @returns {string}
 */
export function numberedName(base, max, isTaken) {
  for (let number = 2; ; number += 1) {
    const suffix = ` (${number})`;
    const name = `${shorten(base, max - suffix.length)}${suffix}`;
    if (!isTaken(name)) return name;
  }
}

/**
 * The case of each song of the file (the first that applies), in the order of the file:
 * - `dup`: the same content as an earlier song of the file; counts as that song.
 * - `A`: a device song with the same id and the same content.
 * - `B`: a device song with the same id, other content (conflict).
 * - `C`: a device song with another id and the same content.
 * - `D`: a device song with another id and the same name, other content (conflict);
 *   among several, the one edited last.
 * - `E`: a new song. `id` is its id when it is added as itself: its id from the file,
 *   or a new one when a damaged stored song has that id.
 * @typedef {{ song: Song, case: 'dup', of: number }
 *   | { song: Song, case: 'A' | 'B' | 'C' | 'D', target: Song, id: string }
 *   | { song: Song, case: 'E', id: string }} SongMatch
 */

/**
 * Step 1: matches the songs of the file.
 * @param {Song[]} fileSongs
 * @param {DeviceLibrary} device
 * @param {() => string} newId
 * @returns {SongMatch[]}
 */
function matchSongs(fileSongs, device, newId) {
  const storedKeys = new Set(device.songKeys);
  const byId = new Map(device.songs.map((song) => [song.id, song]));
  const byContent = new Map();
  const byName = new Map();
  for (const song of device.songs) {
    for (const content of [contentKey(song), noteKey(song)]) {
      if (!byContent.has(content)) byContent.set(content, song);
    }
    const name = songNameKey(song.title, song.artist);
    byName.set(name, byName.has(name) ? editedLast(byName.get(name), song) : song);
  }
  const earlier = new Map();
  // An id of the file is kept unless a stored record (a damaged one: a good one would
  // have matched as A or B) already has it.
  const ownId = (song) => (storedKeys.has(song.id) ? newId() : song.id);

  return fileSongs.map((song, index) => {
    const whole = noteKey(song);
    if (earlier.has(whole)) return { song, case: 'dup', of: earlier.get(whole) };
    earlier.set(whole, index);
    const keyOf = fileKeyOf(song);
    const content = keyOf(song);
    const sameId = byId.get(song.id);
    if (sameId) return { song, case: keyOf(sameId) === content ? 'A' : 'B', target: sameId, id: song.id };
    const sameContent = byContent.get(content);
    if (sameContent) return { song, case: 'C', target: sameContent, id: song.id };
    const sameName = byName.get(songNameKey(song.title, song.artist));
    if (sameName) return { song, case: 'D', target: sameName, id: ownId(song) };
    return { song, case: 'E', id: ownId(song) };
  });
}

/**
 * The case of each setlist of the file:
 * - `already`: a device setlist with the same id and the same content, or with another
 *   id, the same name and the same songs.
 * - `conflict`: a device setlist with the same id, other content (`target`).
 * - `numbered`: another id, the same name, other songs: added with a number.
 * - `new`: added as it is.
 * `id` is its id when added as itself (a new one when a damaged stored setlist has it).
 * @typedef {{ setlist: Setlist, case: 'already' }
 *   | { setlist: Setlist, case: 'conflict', target: Setlist }
 *   | { setlist: Setlist, case: 'numbered' | 'new', id: string }} SetlistMatch
 */

/**
 * Step 2: matches the setlists of the file. Their content is their name and their
 * songs in order, compared with a device setlist's songs that exist.
 * @param {Setlist[]} fileSetlists
 * @param {DeviceLibrary} device
 * @param {(songIds: string[]) => string[]} songsIfSkipped the setlist's songs with the conflicts skipped
 * @param {() => string} newId
 * @returns {SetlistMatch[]}
 */
function matchSetlists(fileSetlists, device, songsIfSkipped, newId) {
  const storedKeys = new Set(device.setlistKeys);
  const deviceSongIds = new Set(device.songs.map((song) => song.id));
  const shownSongs = (setlist) => setlist.songIds.filter((id) => deviceSongIds.has(id));
  const byId = new Map(device.setlists.map((setlist) => [setlist.id, setlist]));
  const byName = new Map();
  for (const setlist of device.setlists) {
    const name = setlistNameKey(setlist.name);
    byName.set(name, [...(byName.get(name) ?? []), setlist]);
  }

  return fileSetlists.map((setlist) => {
    const songIds = songsIfSkipped(setlist.songIds);
    const sameId = byId.get(setlist.id);
    if (sameId) {
      const same = sameId.name === setlist.name && sameSongs(songIds, shownSongs(sameId));
      return same ? { setlist, case: 'already' } : { setlist, case: 'conflict', target: sameId };
    }
    const sameName = byName.get(setlistNameKey(setlist.name)) ?? [];
    if (sameName.some((other) => sameSongs(songIds, shownSongs(other)))) return { setlist, case: 'already' };
    const id = storedKeys.has(setlist.id) ? newId() : setlist.id;
    return { setlist, case: sameName.length > 0 ? 'numbered' : 'new', id };
  });
}

/**
 * Makes a function that maps a setlist's song ids from the file to the songs they
 * ended up as: `destination` of a song of the file; an id of no song of the file
 * stays when the device has that song, else it is left out; a song in it twice
 * keeps only its first place.
 * @param {Song[]} fileSongs
 * @param {Song[]} deviceSongs
 * @param {(index: number) => string} destination
 * @returns {(songIds: string[]) => string[]}
 */
function songIdMapper(fileSongs, deviceSongs, destination) {
  const fileIndex = new Map(fileSongs.map((song, index) => [song.id, index]));
  const deviceSongIds = new Set(deviceSongs.map((song) => song.id));
  return (songIds) => {
    const mapped = songIds.flatMap((id) => {
      if (fileIndex.has(id)) return [destination(fileIndex.get(id))];
      return deviceSongIds.has(id) ? [id] : [];
    });
    return [...new Set(mapped)];
  };
}

// A song with the fields of `fields` and the id and times given, as written into a file
// (songEntry: the stored record's fields in a fixed order).
const songRecord = (fields, id, createdAt, updatedAt) => songEntry({ ...fields, id, createdAt, updatedAt });

/**
 * Plans an import of a checked file into the device's data, for one choice. The
 * conflicts, the summary and the numbers `already` and `damaged` are the same for
 * every choice, so the question can show them from a plan made with any choice; the
 * plan to save is made again with the user's choice on the data read in the saving
 * transaction.
 * @param {object} input
 * @param {import('./library-file.js').LibraryFile} input.file the checked file (readLibraryFile)
 * @param {DeviceLibrary} input.device
 * @param {ImportChoice} input.choice
 * @param {string} input.now the time of the import, an ISO date-time (replaced records
 *   get it, or 1 ms after their stored time when that is not earlier: domain/change-time.js)
 * @param {() => string} input.newId makes a new random id
 * @returns {ImportPlan}
 */
export function planImport({ file, device, choice, now, newId }) {
  const songMatches = matchSongs(file.songs, device, newId);
  const destinationIfSkipped = (index) => {
    const match = songMatches[index];
    if (match.case === 'dup') return destinationIfSkipped(match.of);
    return match.case === 'E' ? match.id : match.target.id;
  };
  const setlistMatches = matchSetlists(
    file.setlists, device, songIdMapper(file.songs, device.songs, destinationIfSkipped), newId,
  );

  const result = {
    added: { songs: 0, setlists: 0 },
    replaced: { songs: 0, setlists: 0 },
    already: { songs: 0, setlists: 0 },
    skipped: { songs: 0, setlists: 0 },
    damaged: { ...file.damaged },
  };
  /** @type {Song[]} */
  const songs = [];
  /** @type {Setlist[]} */
  const setlists = [];

  // Step 3, songs. The names of every song the device will have, for the numbers.
  const songNames = new Set(device.songs.map((song) => songNameKey(song.title, song.artist)));
  const destinations = new Array(file.songs.length);
  const replacedSongs = new Set();
  const songCopies = [];
  songMatches.forEach((match, index) => {
    const { song } = match;
    if (match.case === 'dup') {
      result.already.songs += 1;
    } else if (match.case === 'A' || match.case === 'C') {
      destinations[index] = match.target.id;
      result.already.songs += 1;
    } else if (match.case === 'E') {
      songs.push(songRecord(song, match.id, song.createdAt, song.updatedAt));
      songNames.add(songNameKey(song.title, song.artist));
      destinations[index] = match.id;
      result.added.songs += 1;
    } else if (choice === 'skip') {
      destinations[index] = match.target.id;
      result.skipped.songs += 1;
    } else if (choice === 'replace' && !replacedSongs.has(match.target.id)) {
      // A device song is replaced at most once; a second song of the file for it is kept as both.
      replacedSongs.add(match.target.id);
      songs.push(songRecord({ ...song, privateNote: song.privateNote ?? match.target.privateNote }, match.target.id, match.target.createdAt, changeTime(now, match.target.updatedAt)));
      songNames.add(songNameKey(song.title, song.artist));
      destinations[index] = match.target.id;
      result.replaced.songs += 1;
    } else {
      songCopies.push(index);
    }
  });
  for (const index of songCopies) {
    const match = /** @type {Extract<SongMatch, { target: Song }>} */ (songMatches[index]);
    const { song } = match;
    const title = numberedName(song.title, SONG_FIELD_LIMITS.title, (name) => songNames.has(songNameKey(name, song.artist)));
    // In case B the id is the device song's, so the copy needs a new one.
    const id = match.case === 'B' ? newId() : match.id;
    songs.push(songRecord({ ...song, title }, id, song.createdAt, song.updatedAt));
    songNames.add(songNameKey(title, song.artist));
    destinations[index] = id;
    result.added.songs += 1;
  }
  const destination = (index) => {
    const match = songMatches[index];
    return match.case === 'dup' ? destination(match.of) : destinations[index];
  };
  const mapSongIds = songIdMapper(file.songs, device.songs, destination);

  // Step 3, setlists.
  const setlistNames = new Set(device.setlists.map((setlist) => setlistNameKey(setlist.name)));
  const setlistCopies = [];
  for (const match of setlistMatches) {
    const { setlist } = match;
    if (match.case === 'already') {
      result.already.setlists += 1;
    } else if (match.case === 'new') {
      setlists.push({ ...setlist, id: match.id, songIds: mapSongIds(setlist.songIds) });
      setlistNames.add(setlistNameKey(setlist.name));
      result.added.setlists += 1;
    } else if (match.case === 'numbered') {
      setlistCopies.push({ setlist, id: match.id });
    } else if (choice === 'skip') {
      result.skipped.setlists += 1;
    } else if (choice === 'replace') {
      const { target } = match;
      setlists.push({ id: target.id, name: setlist.name, songIds: mapSongIds(setlist.songIds), createdAt: target.createdAt, updatedAt: changeTime(now, target.updatedAt) });
      setlistNames.add(setlistNameKey(setlist.name));
      result.replaced.setlists += 1;
    } else {
      setlistCopies.push({ setlist, id: newId() });
    }
  }
  // Step 4, setlists added with a number (the songs' numbers were given above).
  for (const { setlist, id } of setlistCopies) {
    const name = numberedName(setlist.name, SETLIST_LIMITS.name, (other) => setlistNames.has(setlistNameKey(other)));
    setlists.push({ ...setlist, id, name, songIds: mapSongIds(setlist.songIds) });
    setlistNames.add(setlistNameKey(name));
    result.added.setlists += 1;
  }

  const conflicts = [
    ...songMatches.filter((match) => match.case === 'B' || match.case === 'D')
      .map(({ song }) => ({ type: /** @type {const} */ ('song'), title: song.title, artist: song.artist })),
    ...setlistMatches.filter((match) => match.case === 'conflict')
      .map(({ setlist }) => ({ type: /** @type {const} */ ('setlist'), name: setlist.name })),
  ];
  const countSongs = (...cases) => songMatches.filter((match) => cases.includes(match.case)).length;
  const countSetlists = (...cases) => setlistMatches.filter((match) => cases.includes(match.case)).length;
  const summary = {
    songs: { new: countSongs('E'), already: countSongs('A', 'C', 'dup'), differ: countSongs('B', 'D') },
    setlists: { new: countSetlists('new', 'numbered'), already: countSetlists('already'), differ: countSetlists('conflict') },
  };
  return { conflicts, summary, writes: { songs, setlists }, result };
}
