// Settings repository: the device's preferences (ARCHITECTURE.md, data layer): the font
// size of the song text (songs.md, "Song view (M3)", Font size), the choice of one
// column or columns (songs.md, Columns on a wide screen), full screen in play mode
// (play-mode.md, Full screen; T-153), Show videos in play mode
// (settings.md, Play mode; T-095), the chord notation (settings.md, Chord notation; M10),
// the theme (settings.md, Theme; M101; its key is read by theme-start.js too),
// the accent colour (settings.md, Accent colour; T-154; its key is read by theme-start.js too),
// the language (languages.md, Choosing the language; M310),
// the nickname and the band access key of the live room (live-room.md, Live room in Settings; T-220),
// the place where a setlist was left in play mode (play-mode.md, "Continue") and the
// state of the backup reminder (import-export.md, "Backup reminder"; M101); Reset data
// forgets the last two (settings.md).
// Preferences live in localStorage — enough for a few small values; songs get their
// own storage (M5). What is read is validated. When the browser does not allow
// storage (e.g. private mode) or storage is full, the value is kept in memory while
// the app is open; any other error is a bug and is not hidden.

import { normalizeKey } from '../domain/band-key.js';
import { DEFAULT_CHORD_NOTATION, isChordNotation } from '../domain/chord-notation.js';
import { DEFAULT_COLUMNS, isColumnsChoice } from '../domain/columns.js';
import { DEFAULT_FONT_SIZE, isFontSize } from '../domain/font-size.js';
import { readNickname } from '../domain/nickname.js';
import { DEFAULT_ACCENT, isAccent } from '../domain/accent.js';
import { DEFAULT_THEME, isTheme } from '../domain/theme.js';
import { readResumes, withResume } from '../domain/resume.js';
import { NO_BACKUP_STATE, afterBackup, readBackupState, withChange, withSnooze } from '../domain/backup-reminder.js';

const RESUME_KEY = 'setlist.resume';
const BACKUP_KEY = 'setlist.backup';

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

const playFullScreen = preference('setlist.playFullScreen', (stored) => stored === 'true');

// A key of its own: the Song view's choice stays apart from play mode's (songs.md, Full screen; T-157).
const songFullScreen = preference('setlist.songFullScreen', (stored) => stored === 'true');

const chordNotation = preference('setlist.chordNotation', (stored) => (isChordNotation(stored) ? stored : DEFAULT_CHORD_NOTATION));

// The key is read by app/theme-start.js as well (the first picture): keep the two in sync.
const theme = preference('setlist.theme', (stored) => (isTheme(stored) ? stored : DEFAULT_THEME));

// The key is read by app/theme-start.js as well (the first picture): keep the two in sync.
const accent = preference('setlist.accent', (stored) => (isAccent(stored) ? stored : DEFAULT_ACCENT));

// As stored: which languages are offered is known only to ui/language.js, which checks it.
const languageChoice = preference('setlist.language', (stored) => stored);

const nickname = preference('setlist.nickname', readNickname);

const bandKey = preference('setlist.bandKey', (stored) => normalizeKey(stored) ?? '');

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
 * Whether play mode is in full screen (play-mode.md, Full screen; T-153); off when
 * nothing is stored or the stored text is not valid.
 * @returns {Promise<boolean>}
 */
export const getPlayFullScreen = () => playFullScreen.get();

/**
 * Remembers full screen in play mode on the device (in memory only when storage fails).
 * @param {boolean} on
 * @returns {Promise<void>}
 */
export const setPlayFullScreen = (on) => playFullScreen.set(on);

/**
 * Whether the Song view is in full screen (songs.md, Song view, Full screen; T-157),
 * apart from play mode's; off when nothing is stored or the stored text is not valid.
 * @returns {Promise<boolean>}
 */
export const getSongFullScreen = () => songFullScreen.get();

/**
 * Remembers full screen in the Song view on the device (in memory only when storage fails).
 * @param {boolean} on
 * @returns {Promise<void>}
 */
export const setSongFullScreen = (on) => songFullScreen.set(on);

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

/**
 * The theme (Theme, M101); Automatic when nothing is stored or the stored text is not valid.
 * @returns {Promise<import('../domain/theme.js').Theme>}
 */
export const getTheme = () => theme.get();

/**
 * Remembers the theme on the device (in memory only when storage fails).
 * @param {import('../domain/theme.js').Theme} value
 * @returns {Promise<void>}
 */
export const setTheme = (value) => theme.set(value);

/**
 * The accent colour (Accent colour, T-154); Orange when nothing is stored or the stored text is not valid.
 * @returns {Promise<import('../domain/accent.js').Accent>}
 */
export const getAccent = () => accent.get();

/**
 * Remembers the accent colour on the device (in memory only when storage fails).
 * @param {import('../domain/accent.js').Accent} value
 * @returns {Promise<void>}
 */
export const setAccent = (value) => accent.set(value);

/**
 * The stored choice of the language, not checked; null when none is stored.
 * @returns {Promise<string | null>}
 */
export const getLanguageChoice = () => languageChoice.get();

/**
 * Remembers the choice of the language on the device (in memory only when storage fails).
 * @param {string} choice 'auto' or the code of a language (domain/language.js)
 * @returns {Promise<void>}
 */
export const setLanguageChoice = (choice) => languageChoice.set(choice);

/**
 * The nickname filled in when joining a live room; '' when none is stored or it is not valid.
 * @returns {Promise<string>}
 */
export const getNickname = () => nickname.get();

/**
 * Remembers the nickname on the device (in memory only when storage fails).
 * @param {string} text as typed; kept as one line, trimmed (domain/nickname.js)
 * @returns {Promise<void>}
 */
export const setNickname = (text) => nickname.set(readNickname(text));

/**
 * The band access key in its one form (domain/band-key.js); '' when none is stored or it
 * is not valid. Never written to a log or an address.
 * @returns {Promise<string>}
 */
export const getBandKey = () => bandKey.get();

/**
 * Remembers the band access key on the device (in memory only when storage fails).
 * @param {string} key in its one form; '' forgets the key
 * @returns {Promise<void>}
 */
export const setBandKey = (key) => bandKey.set(key);

/**
 * A stored text shared by every tab of the app, read afresh each time (another tab
 * may have changed it). When storage refuses, the text this run wrote is kept in
 * memory while the app is open and wins over storage; once storage takes a write
 * again, storage is the one truth again. Also used by data/sync/sync-state.js.
 * @param {string} key the localStorage key
 */
export function sharedText(key) {
  /** @type {string | null} */
  let inMemory = null;
  return {
    /** @returns {string | null} null: none stored, or storage refused */
    read() {
      if (inMemory !== null) return inMemory;
      try {
        return globalThis.localStorage?.getItem(key) ?? null; // none in very old browsers
      } catch (error) {
        rethrowUnlessRefused(error); // refused: none
        return null;
      }
    },
    /** @param {string} text */
    write(text) {
      try {
        const storage = globalThis.localStorage; // blocked site data: this read itself throws
        if (!storage) { // none in very old browsers
          inMemory = text;
          return;
        }
        storage.setItem(key, text);
        inMemory = null;
      } catch (error) {
        rethrowUnlessRefused(error);
        inMemory = text; // refused: kept in memory while the app is open
      }
    },
    /**
     * Removes the stored text; never throws when storage is refused.
     * @param {string} empty the text that means nothing stored, kept in memory when
     *   storage refuses (a stored text may then remain, so memory wins with it)
     */
    remove(empty) {
      inMemory = null;
      try {
        globalThis.localStorage?.removeItem(key);
      } catch (error) {
        rethrowUnlessRefused(error);
        inMemory = empty;
      }
    },
  };
}

const resumes = sharedText(RESUME_KEY);

// The places as they are now (expired ones dropped).
function currentResumes() {
  return readResumes(resumes.read(), Date.now());
}

function saveResumes(list) {
  resumes.write(JSON.stringify(list));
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
  resumes.remove('[]');
}

/**
 * Forgets the places remembered by play mode for these setlists (a sync deleted
 * them; sync.md, "Merge"). Never throws when storage is refused.
 * @param {string[]} setlistIds
 * @returns {Promise<void>}
 */
export async function forgetResumesOf(setlistIds) {
  const list = currentResumes();
  const kept = list.filter((resume) => !setlistIds.includes(resume.setlistId));
  if (kept.length < list.length) saveResumes(kept);
}

const backup = sharedText(BACKUP_KEY);

// The backup state as it is now (domain/backup-reminder.js).
const currentBackup = () => readBackupState(backup.read());
const saveBackup = (state) => backup.write(JSON.stringify(state));

/**
 * The state of the backup reminder (import-export.md, "Backup reminder"): the last
 * backup, the first change since it and the last Not now.
 * @returns {Promise<import('../domain/backup-reminder.js').BackupState>}
 */
export async function getBackupState() {
  return currentBackup();
}

/**
 * Remembers that the songs or setlists changed just now (kept as the first change
 * since the last backup). Called by data/database.js after every saved write, so no
 * write can forget it. Never throws when storage is refused.
 */
export function markDataChanged() {
  const state = currentBackup();
  const changed = withChange(state, Date.now());
  if (changed !== state) saveBackup(changed);
}

/**
 * Remembers that Back up everything sent the file out just now.
 * @returns {Promise<void>}
 */
export async function setBackedUp() {
  saveBackup(afterBackup(Date.now()));
}

/**
 * Remembers Not now of the backup reminder, just now.
 * @returns {Promise<void>}
 */
export async function setBackupSnoozed() {
  saveBackup(withSnooze(currentBackup(), Date.now()));
}

/**
 * Forgets the backup state (Reset data, settings.md): no backup and no change.
 * Never throws when storage is refused.
 * @returns {Promise<void>}
 */
export async function forgetBackupState() {
  backup.remove(JSON.stringify(NO_BACKUP_STATE));
}
