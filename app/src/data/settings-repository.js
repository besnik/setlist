// Settings repository: the device's preferences (ARCHITECTURE.md, data layer): the font
// size of the song text (songs.md, "Song view (M3)", Font size), the choice of one
// column or columns (songs.md, Columns on a wide screen), Show videos in play mode
// (settings.md, Play mode; T-095) and the place where a
// setlist was left in play mode (play-mode.md, "Continue"), which Reset data forgets
// (settings.md).
// Preferences live in localStorage — enough for a few small values; songs get their
// own storage (M5). What is read is validated. When the browser does not allow
// storage (e.g. private mode) or storage is full, the value is kept in memory while
// the app is open; any other error is a bug and is not hidden.

import { DEFAULT_COLUMNS, isColumnsChoice } from '../domain/columns.js';
import { DEFAULT_FONT_SIZE, isFontSize } from '../domain/font-size.js';
import { readResumes, withResume } from '../domain/resume.js';

const FONT_SIZE_KEY = 'setlist.fontSize';
const COLUMNS_KEY = 'setlist.columns';
const RESUME_KEY = 'setlist.resume';
const PLAY_VIDEO_KEY = 'setlist.playVideo';

/** @type {number | null} the last size set in this run; it wins over storage, which may have refused it */
let fontSizeInMemory = null;

// The errors of a browser that does not allow storage or whose storage is full.
const STORAGE_REFUSED = new Set(['SecurityError', 'QuotaExceededError']);

function rethrowUnlessRefused(error) {
  if (!STORAGE_REFUSED.has(error?.name)) throw error;
}

/**
 * The chosen font size in px, or the default when none is stored or it is not valid.
 * @returns {Promise<number>}
 */
export async function getFontSize() {
  if (fontSizeInMemory !== null) return fontSizeInMemory;
  let stored = null;
  try {
    stored = globalThis.localStorage?.getItem(FONT_SIZE_KEY) ?? null; // none in very old browsers
  } catch (error) {
    rethrowUnlessRefused(error); // refused: the default below
  }
  const size = Number(stored);
  return isFontSize(size) ? size : DEFAULT_FONT_SIZE;
}

/**
 * Remembers the font size on the device (in memory only when storage fails).
 * @param {number} size a valid size (domain/font-size.js)
 * @returns {Promise<void>}
 */
export async function setFontSize(size) {
  fontSizeInMemory = size;
  try {
    globalThis.localStorage?.setItem(FONT_SIZE_KEY, String(size));
  } catch (error) {
    rethrowUnlessRefused(error); // refused: the size stays in memory while the app is open
  }
}

/** @type {import('../domain/columns.js').ColumnsChoice | null} the last choice set in this run; it wins over storage */
let columnsInMemory = null;

/**
 * The choice of one column or columns, or the default when none is stored or it is not valid.
 * @returns {Promise<import('../domain/columns.js').ColumnsChoice>}
 */
export async function getColumns() {
  if (columnsInMemory !== null) return columnsInMemory;
  let stored = null;
  try {
    stored = globalThis.localStorage?.getItem(COLUMNS_KEY) ?? null;
  } catch (error) {
    rethrowUnlessRefused(error); // refused: the default below
  }
  return isColumnsChoice(stored) ? stored : DEFAULT_COLUMNS;
}

/**
 * Remembers the choice on the device (in memory only when storage fails).
 * @param {import('../domain/columns.js').ColumnsChoice} choice
 * @returns {Promise<void>}
 */
export async function setColumns(choice) {
  columnsInMemory = choice;
  try {
    globalThis.localStorage?.setItem(COLUMNS_KEY, choice);
  } catch (error) {
    rethrowUnlessRefused(error); // refused: the choice stays in memory while the app is open
  }
}

/** @type {boolean | null} the last choice set in this run; it wins over storage */
let playVideoInMemory = null;

/**
 * Whether play mode shows the video block (Show videos in play mode); off when nothing
 * is stored or the stored text is not valid.
 * @returns {Promise<boolean>}
 */
export async function getPlayVideo() {
  if (playVideoInMemory !== null) return playVideoInMemory;
  let stored = null;
  try {
    stored = globalThis.localStorage?.getItem(PLAY_VIDEO_KEY) ?? null;
  } catch (error) {
    rethrowUnlessRefused(error); // refused: the default below
  }
  return stored === 'true';
}

/**
 * Remembers Show videos in play mode on the device (in memory only when storage fails).
 * @param {boolean} on
 * @returns {Promise<void>}
 */
export async function setPlayVideo(on) {
  playVideoInMemory = on;
  try {
    globalThis.localStorage?.setItem(PLAY_VIDEO_KEY, String(on));
  } catch (error) {
    rethrowUnlessRefused(error); // refused: the choice stays in memory while the app is open
  }
}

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
