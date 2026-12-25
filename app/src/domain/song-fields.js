// The rules of a song's fields (product spec songs.md, "Manage songs (M5)": Song form,
// Saved on the device, Security): the maximum lengths, the clean-up of one-line
// fields, the errors shown when saving, and the check of a record read from storage.
// Pure logic, no browser APIs. Not a security filter: safety comes from escaping on
// output (ui/html.js); cleanLine only tidies one-line fields.

import { NOTATIONS, SONG_FORMATS, songFormat, songNotation, songTranspose } from './songs.js';
import { youtubeVideoId } from './youtube.js';
import { sameTags, songTags } from './song-tags.js';

/**
 * The maximum length of each text field, in UTF-16 code units (what a browser
 * counts: an emoji counts as 2); `tag` is the length of one tag, `tags` the number of
 * tags of a song (songs.md, "Song tags").
 */
export const SONG_FIELD_LIMITS = Object.freeze({ title: 200, artist: 200, key: 20, tag: 30, tags: 10, privateNote: 1000, source: 100, video: 300, text: 50000 });

/**
 * The fields the user enters (the song form). `source` empty means no source, `video`
 * empty no video, `tags` empty no tags, `privateNote` empty no note.
 * @typedef {object} SongFields
 * @property {string} title
 * @property {string} artist
 * @property {string} key
 * @property {string[]} tags (songs.md, "Song tags")
 * @property {string} privateNote (songs.md, "Private note")
 * @property {import('./songs.js').SongFormat} format
 * @property {import('./songs.js').Notation} notation
 * @property {string} text
 * @property {string} source
 * @property {string} video a YouTube link (songs.md, "Video link")
 */

/**
 * What is wrong with a typed value, here and in the other rules of the domain: a code and
 * the numbers of its message. The words are in ui/wording/field-errors.js.
 * @typedef {{ code: 'title-missing' | 'name-missing' | 'nickname-missing' | 'pin-incomplete' | 'no-format' | 'no-notation' | 'not-youtube' }
 *   | { code: 'too-long', length: number, max: number }
 *   | { code: 'too-many-tags', max: number }
 *   | { code: 'too-many-songs', count: number, max: number }} InputError
 */

/** @typedef {{ field: keyof SongFields } & InputError} FieldError */

/**
 * The error of a text longer than its maximum (in UTF-16 code units), or null.
 * @param {string} text
 * @param {number} max
 * @returns {InputError | null}
 */
export const lengthError = (text, max) => (text.length > max ? { code: 'too-long', length: text.length, max } : null);

// Invisible characters removed from one-line fields: the ASCII control characters
// (tab and line breaks are turned into spaces first), the zero-width space, the byte
// order mark, and the marks that change the text direction.
const LINE_BREAK_OR_TAB = /\r\n|[\t\n\r]/g;
const INVISIBLE = /[\u0000-\u001F\u007F​﻿؜‎‏‪-‮⁦-⁩]/g;

/**
 * Cleans a one-line field (title, artist, key, source, video): a tab or a line break becomes
 * one space, invisible control characters are removed, spaces around are trimmed.
 * Letters, accents, emoji and all visible characters stay.
 * @param {string} value
 * @returns {string}
 */
export function cleanLine(value) {
  return value.replace(LINE_BREAK_OR_TAB, ' ').replace(INVISIBLE, '').trim();
}

/**
 * Cleans the private note: as a one-line field, but its line breaks stay (as `\n`).
 * @param {string} value
 * @returns {string}
 */
export function cleanNote(value) {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  return lines.map((line) => line.replace(LINE_BREAK_OR_TAB, ' ').replace(INVISIBLE, '')).join('\n').trim();
}

/**
 * The fields as they are saved: the one-line fields and the private note cleaned, the
 * tags cleaned and sorted (song-tags.js), the text as written.
 * @param {SongFields} fields
 * @returns {SongFields}
 */
export function cleanFields(fields) {
  const { title, artist, key, tags, privateNote, source, video } = fields;
  return { ...fields, title: cleanLine(title), artist: cleanLine(artist), key: cleanLine(key), tags: songTags(tags), privateNote: cleanNote(privateNote), source: cleanLine(source), video: cleanLine(video) };
}

/**
 * The fields of a stored song as the form shows them: no source, video or note is an empty field,
 * no tags an empty list, and the text has the `\n` line breaks of a text area, so an
 * unchanged form compares equal.
 * @param {import('./songs.js').Song} song
 * @returns {SongFields}
 */
export function fieldsOf({ title, artist, key, tags = [], privateNote = '', format, notation, text, source = '', video = '' }) {
  return { title, artist, key, tags: [...tags], privateNote, format, notation, text: text.replace(/\r\n?/g, '\n'), source, video };
}

/**
 * Whether the cleaned fields are those the form opened with (nothing to save). The
 * tags compare as lists whose order does not count (they are kept sorted).
 * @param {SongFields} fields
 * @param {SongFields} opened
 */
export function sameFields(fields, opened) {
  return Object.keys(opened).every((field) => (field === 'tags' ? sameTags(fields.tags, opened.tags) : fields[field] === opened[field]));
}

/**
 * The errors that stop a save, in the order of the form's fields: the title is
 * required, no field is longer than its maximum, at most 10 tags of at most 30
 * characters (one error for the field: the count first), the format and the notation are
 * allowed values, a video is a YouTube link the app can read (or empty). Expects the
 * one-line fields already cleaned (cleanLine).
 * @param {SongFields} fields
 * @returns {FieldError[]}
 */
export function songFieldErrors(fields) {
  /** @type {FieldError[]} */
  const errors = [];
  const add = (field, /** @type {InputError | null} */ error) => {
    if (error) errors.push({ field, ...error });
  };
  const tooLong = (field) => add(field, lengthError(fields[field], SONG_FIELD_LIMITS[field]));
  if (fields.title.trim() === '') add('title', { code: 'title-missing' });
  else tooLong('title');
  tooLong('artist');
  tooLong('key');
  add('tags', tagsError(fields.tags));
  if (!SONG_FORMATS.includes(fields.format)) add('format', { code: 'no-format' });
  if (!NOTATIONS.includes(fields.notation)) add('notation', { code: 'no-notation' });
  tooLong('text');
  tooLong('privateNote');
  tooLong('source');
  const videoLength = errors.length;
  tooLong('video');
  if (errors.length === videoLength && fields.video !== '' && youtubeVideoId(fields.video) === null) {
    add('video', { code: 'not-youtube' });
  }
  return errors;
}

/**
 * The error of the tags that break a limit (songs.md, "Song tags"), or null when they
 * keep both: too many tags, else the first tag over the length. Expects cleaned tags.
 * @param {readonly string[]} tags
 * @returns {InputError | null}
 */
export function tagsError(tags) {
  if (tags.length > SONG_FIELD_LIMITS.tags) return { code: 'too-many-tags', max: SONG_FIELD_LIMITS.tags };
  const long = tags.find((tag) => tag.length > SONG_FIELD_LIMITS.tag);
  return long === undefined ? null : lengthError(long, SONG_FIELD_LIMITS.tag);
}

// An ISO date-time as made by `new Date().toISOString()`, and a date 'YYYY-MM-DD'.
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isText = (value, max) => typeof value === 'string' && value.length <= max;
const isDate = (value, pattern) => typeof value === 'string' && pattern.test(value) && !Number.isNaN(Date.parse(value));
// The tags of a record as kept (cleaned, without repeats, sorted), or null when they
// are not a list of texts or break a limit after cleaning; a missing list is no tags.
const checkedTags = (tags) => {
  if (tags === undefined) return [];
  if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === 'string')) return null;
  const kept = songTags(tags);
  return tagsError(kept) === null ? kept : null;
};

/**
 * True for an ISO date-time as made by `new Date().toISOString()` (the added and
 * changed times of songs and setlists).
 * @param {unknown} value
 * @returns {value is string}
 */
export function isDateTime(value) {
  return isDate(value, ISO_DATE_TIME);
}

/** The maximum length of the id of a song or a setlist (the app's own have 36 characters). */
const RECORD_ID_LIMIT = 100;
// Half of a character outside the basic plane, alone: no address can hold it.
const HALF_CHARACTER = /\p{Surrogate}/u;

/**
 * True for a usable id of a song or a setlist: a text that is not empty, is at most
 * RECORD_ID_LIMIT long and can be a part of an address (ui/routes.js). The one check of
 * an id, for records, the songs of a setlist and deletion marks.
 * @param {unknown} value
 * @returns {value is string}
 */
export function isRecordId(value) {
  return typeof value === 'string' && value !== '' && value.length <= RECORD_ID_LIMIT && !HALF_CHARACTER.test(value);
}

/**
 * Checks a record read from storage and returns it as a `Song`, or null when it is
 * damaged: not an object, a missing or unusable id (isRecordId), a field of the wrong type or longer than its
 * maximum, or a date that is not one. A missing or unknown format or notation is not
 * damage: it gets the fallback of "Song format" (`plain`, `unknown`), and a missing or
 * bad transposition counts as 0 (left out). Tags are cleaned, without repeats and
 * sorted (song-tags.js); more than 10 or one longer than 30 after cleaning is damage,
 * and no tags are left out. A video is checked only for its type and
 * length: a text that is not a YouTube link is kept (the Song view shows no video for
 * it). The result has
 * only the fields of the `Song` type; the record is not changed.
 * @param {unknown} record
 * @returns {import('./songs.js').Song | null}
 */
export function validateSong(record) {
  if (typeof record !== 'object' || record === null) return null;
  const { id, title, artist, key, tags, privateNote, text, source, video, importedAt, createdAt, updatedAt, format, notation, transpose } = /** @type {Record<string, unknown>} */ (record);
  const keptTags = checkedTags(tags);
  const valid =
    keptTags !== null &&
    isRecordId(id) &&
    isText(title, SONG_FIELD_LIMITS.title) &&
    isText(artist, SONG_FIELD_LIMITS.artist) &&
    isText(key, SONG_FIELD_LIMITS.key) &&
    (privateNote === undefined || isText(privateNote, SONG_FIELD_LIMITS.privateNote)) &&
    isText(text, SONG_FIELD_LIMITS.text) &&
    (source === undefined || isText(source, SONG_FIELD_LIMITS.source)) &&
    (video === undefined || isText(video, SONG_FIELD_LIMITS.video)) &&
    (importedAt === undefined || isDate(importedAt, ISO_DATE)) &&
    isDateTime(createdAt) &&
    isDateTime(updatedAt);
  if (!valid) return null;
  /** @type {import('./songs.js').Song} */
  const song = { id, title, artist, key, text, format: songFormat(format), notation: songNotation(notation), createdAt, updatedAt };
  if (keptTags.length > 0) song.tags = keptTags;
  if (privateNote !== undefined) song.privateNote = privateNote;
  if (source !== undefined) song.source = source;
  if (video !== undefined) song.video = video;
  if (importedAt !== undefined) song.importedAt = importedAt;
  const shift = songTranspose(transpose);
  if (shift !== 0) song.transpose = shift;
  return song;
}
