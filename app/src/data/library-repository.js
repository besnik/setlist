// Library repository: the songbook as a whole, for import and export (product spec
// import-export.md; ARCHITECTURE.md, "Import and export"). Reads all songs and all
// setlists for an export. Every record read is checked as the song and setlist
// repositories check it (validateSong, validateSetlist), so damaged records are left
// out of every file. Unlike those repositories it never falls back to the sample
// songs: when storage is refused or closed it rejects with the failure's name
// (STORAGE_FAILURES in data/database.js), so a backup never holds the samples in
// place of the user's songs.

import { SETLISTS, SONGS, getAll } from './database.js';
import { validateSong } from '../domain/song-fields.js';
import { validateSetlist } from '../domain/setlists.js';

/**
 * Returns all good songs and setlists of the device, in no particular order.
 * Callers get copies they may change.
 * @returns {Promise<{ songs: import('../domain/songs.js').Song[], setlists: import('../domain/setlists.js').Setlist[] }>}
 */
export async function readLibrary() {
  const [songRecords, setlistRecords] = await Promise.all([getAll(SONGS), getAll(SETLISTS)]);
  return {
    songs: songRecords.map(validateSong).filter((song) => song !== null),
    setlists: setlistRecords.map(validateSetlist).filter((setlist) => setlist !== null),
  };
}
