// Settings repository: the device's preferences (ARCHITECTURE.md, data layer): the font
// size of the song text (songs.md, "Song view (M3)", Font size), the choice of one
// column or columns (songs.md, Columns on a wide screen), Show videos in play mode
// (settings.md, Play mode; T-095), the chord notation (settings.md, Chord notation; M10)
// and the place where a setlist was left in play mode (play-mode.md, "Continue"), which
// Reset data forgets (settings.md).
// Preferences live in localStorage — enough for a few small values; songs get their
// own storage (M5). What is read is validated. When the browser does not allow
// storage (e.g. private mode) or storage is full, the value is kept in memory while
// the app is open; any other error is a bug and is not hidden.

import { DEFAULT_CHORD_NOTATION, isChordNotation } from '../domain/chord-notation.js';
import { DEFAULT_COLUMNS, isColumnsChoice } from '../domain/columns.js';
import { DEFAULT_FONT_SIZE, isFontSize } from '../domain/font-size.js';
import { readResumes, withResume } from '../domain/resume.js';

const RESUME_KEY = 'setlist.resume';

// The errors of a browser that does not allow storage or whose storage is full.
const STORAGE_REFUSED = new Set(['SecurityError', 'QuotaExceededError']);

function rethrowUnlessRefused(error) {
  if (!STORAGE_REFUSED.has(error?.name)) throw error;
}

/**
 * One preference of the device under one key of localStorage: `get` reads and checks
 * the stored text, `set` stores a value. The last value set in this run wins over
 * storage, which may have refused it (it is then kept in memory while the app is open).
 * @template T
 * @param {string} key the localStorage key
 * @param {(stored: string | null) => T} read the value of the stored text (null: none
 *   stored or storage refused); the default when it is not valid
 * @returns {{ get: () => Promise<T>, set: (value: T) => Promise<void> }}
 */
function preference(key, read) {
  /** @type {{ value: T } | null} */
  let inMemory = null;
  return {
    async get() {
      if (inMemory !== null) return inMemory.value;
      let stored = null;
      try {
        stored = globalThis.localStorage?.getItem(key) ?? null; // none in very old browsers
      } catch (error) {
        rethrowUnlessRefused(error); // refused: the default
      }
      return read(stored);
    },
    async set(value) {
      inMemory = { value };
      try {
        globalThis.localStorage?.setItem(key, String(value));
      } catch (error) {
        rethrowUnlessRefused(error); // refused: the value stays in memory while the app is open
      }
    },
  };
}

const fontSize = preference('setlist.fontSize', (stored) => {
  const size = Number(stored);
  return isFontSize(size) ? size : DEFAULT_FONT_SIZE;
});

const columns = preference('setlist.columns', (stored) => (isColumnsChoice(stored) ? stored : DEFAULT_COLUMNS));

const playVideo = preference('setlist.playVideo', (stored) => stored === 'true');

const chordNotation = preference('setlist.chordNotation', (stored) => (isChordNotation(stored) ? stored : DEFAULT_CHORD_NOTATION));

/**
 * The chosen font size in px, or the default when none is stored or it is not valid.
 * @returns {Promise<number>}
 */
export const getFontSize = () => fontSize.get();

/**
 * Remembers the font size on the device (in memory only when storage fails).
 * @param {number} size a valid size (domain/font-size.js)
 * @returns {Promise<void>}
 */
export const setFontSize = (size) => fontSize.set(size);

/**
 * The choice of one column or columns, or the default when none is stored or it is not valid.
 * @returns {Promise<import('../domain/columns.js').ColumnsChoice>}
 */
export const getColumns = () => columns.get();

/**
 * Remembers the choice on the device (in memory only when storage fails).
 * @param {import('../domain/columns.js').ColumnsChoice} choice
 * @returns {Promise<void>}
 */
export const setColumns = (choice) => columns.set(choice);

/**
 * Whether play mode shows the video block (Show videos in play mode); off when nothing
 * is stored or the stored text is not valid.
 * @returns {Promise<boolean>}
 */
export const getPlayVideo = () => playVideo.get();

/**
 * Remembers Show videos in play mode on the device (in memory only when storage fails).
 * @param {boolean} on
 * @returns {Promise<void>}
 */
export const setPlayVideo = (on) => playVideo.set(on);

/**
 * The chord notation the chords are shown in (Chord notation, M10); As written when
 * nothing is stored or the stored text is not valid.
 * @returns {Promise<import('../domain/chord-notation.js').ChordNotation>}
 */
export const getChordNotation = () => chordNotation.get();

/**
 * Remembers the chord notation on the device (in memory only when storage fails).
 * @param {import('../domain/chord-notation.js').ChordNotation} notation
 * @returns {Promise<void>}
 */
export const setChordNotation = (notation) => chordNotation.set(notation);

/** @type {import('../domain/resume.js').Resume[] | null} the places as last set in this run; they win over storage, which may have refused them */
let resumesInMemory = null;

// The places as they are now: stored text read afresh (another tab may have changed it),
// or what this run set when storage refuses.
function currentResumes() {
  const now = Date.now();
  if (resumesInMemory !== null) return readResumes(JSON.stringify(resumesInMemory), now);
  let stored = null;
  try {
    stored = globalThis.localStorage?.getItem(RESUME_KEY) ?? null;
  } catch (error) {
    rethrowUnlessRefused(error); // refused: no place
  }
  return readResumes(stored, now);
}

function saveResumes(resumes) {
  try {
    const storage = globalThis.localStorage; // blocked site data: this read itself throws
    if (!storage) { // none in very old browsers
      resumesInMemory = resumes;
      return;
    }
    storage.setItem(RESUME_KEY, JSON.stringify(resumes));
    resumesInMemory = null; // storage took it: it is the one truth again
  } catch (error) {
    rethrowUnlessRefused(error);
    resumesInMemory = resumes; // refused: kept in memory while the app is open
  }
}

/**
 * The place where this setlist was left in play mode, or null when there is none or it
 * is older than 12 hours (domain/resume.js).
 * @param {string} setlistId
 * @returns {Promise<import('../domain/resume.js').Resume | null>}
 */
export async function getResume(setlistId) {
  return currentResumes().find((resume) => resume.setlistId === setlistId) ?? null;
}

/**
 * Remembers that play mode showed this song of the setlist just now. Places that
 * expired are dropped on the way, so the stored text stays small.
 * @param {string} setlistId
 * @param {string} songId
 * @returns {Promise<void>}
 */
export async function setResume(setlistId, songId) {
  saveResumes(withResume(currentResumes(), { setlistId, songId, at: Date.now() }));
}

/**
 * Forgets every place remembered by play mode (Reset data, settings.md): in storage
 * and in memory. Never throws when storage is refused: the places in memory are
 * forgotten all the same.
 * @returns {Promise<void>}
 */
export async function forgetResumes() {
  resumesInMemory = null;
  try {
    globalThis.localStorage?.removeItem(RESUME_KEY);
  } catch (error) {
    rethrowUnlessRefused(error);
    resumesInMemory = []; // refused: a stored place may remain, so memory wins with none
  }
}
