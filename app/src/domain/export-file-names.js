// The names of exported files (product spec import-export.md, "File names"): a dated
// name for Back up everything (the backup), for chosen songs and for chosen setlists, the song's title or the setlist's name
// otherwise, made safe for every system's file names. Pure logic, no browser APIs.
// Only the export uses these names; nothing in an imported file is ever used as a
// file name.

/** The longest name kept from a title or a setlist name (without `.json`). */
export const FILE_NAME_LIMIT = 80;

// Characters no file name may hold on Windows, and invisible ones: the control
// characters, the zero-width characters, the byte order mark and the marks that
// change the text direction (one could make "gpj.json" show as "nosj.jpg").
const NOT_ALLOWED = /[\\/:*?"<>|\u0000-\u001F\u007F-\u009F​-‏‪-‮⁠-⁩﻿؜]/g;
const EDGES = /^[\s.]+|[\s.]+$/g;

/**
 * The device's date of the given moment, 'YYYY-MM-DD' (local time, not UTC, so an
 * export at 1 am is named by the day it was made).
 * @param {Date} date
 * @returns {string}
 */
export function localDate(date) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * A title or a name made safe as a file name: the characters `\ / : * ? " < > |`
 * and invisible ones become '-', spaces and dots at the start and the end are
 * removed, and it is shortened to FILE_NAME_LIMIT characters (never in the middle of
 * an emoji). Letters with accents stay. Returns `fallback` when nothing is left.
 * @param {string} name
 * @param {string} fallback
 * @returns {string}
 */
export function safeFileName(name, fallback) {
  let safe = name.replace(NOT_ALLOWED, '-').replace(EDGES, '');
  if (safe.length > FILE_NAME_LIMIT) {
    const cut = /[\uD800-\uDBFF]/.test(safe[FILE_NAME_LIMIT - 1]) ? FILE_NAME_LIMIT - 1 : FILE_NAME_LIMIT;
    safe = safe.slice(0, cut).replace(EDGES, '');
  }
  return safe === '' ? fallback : safe;
}

/**
 * Back up everything (the backup): 'setlist-backup-2026-11-30.json'.
 * @param {Date} today
 * @returns {string}
 */
export function backupFileName(today) {
  return `setlist-backup-${localDate(today)}.json`;
}

/**
 * Export songs…: 'setlist-songs-2026-11-30.json'.
 * @param {Date} today
 * @returns {string}
 */
export function songsFileName(today) {
  return `setlist-songs-${localDate(today)}.json`;
}

/**
 * Export setlists…: 'setlist-setlists-2026-11-30.json' (also for one setlist).
 * @param {Date} today
 * @returns {string}
 */
export function setlistsFileName(today) {
  return `setlist-setlists-${localDate(today)}.json`;
}

/**
 * One song: its title, e.g. 'Tichá noc.json'; 'song.json' when nothing is left.
 * @param {string} title
 * @returns {string}
 */
export function songFileName(title) {
  return `${safeFileName(title, 'song')}.json`;
}

/**
 * A setlist: its name, e.g. 'Friday gig.json'; 'setlist.json' when nothing is left.
 * @param {string} name
 * @returns {string}
 */
export function setlistFileName(name) {
  return `${safeFileName(name, 'setlist')}.json`;
}
