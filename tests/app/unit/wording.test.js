// The words of ui/wording/ (product spec languages.md, "Sentences, numbers and dates"; the
// messages: songs.md, setlists.md, live-room.md): what is wrong with a typed value, and a
// day and time, in English and in a language with other dates. The lines of the live room
// are in led-room.test.js.

import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { nicknameError, pinError } from '../../../app/src/domain/member-room.js';
import { roomNameError } from '../../../app/src/domain/room-name.js';
import { setlistNameErrors, setlistSongsError } from '../../../app/src/domain/setlists.js';
import { songFieldErrors } from '../../../app/src/domain/song-fields.js';
import { setLanguage, t } from '../../../app/src/ui/texts.js';
import { dayAndTime, shortDate, versionTime } from '../../../app/src/ui/wording/day-time.js';
import { fieldErrorText } from '../../../app/src/ui/wording/field-errors.js';

const NOW = new Date(2026, 11, 15, 20, 30);
const at = (...parts) => new Date(...parts).toISOString();
const SK = { 'time.todayAt': 'dnes o {time}', 'time.dateAt': '{date} o {time}' };
const LANGUAGES = [{ code: 'sk', name: 'Slovenčina', load: async () => ({ default: SK }), complete: false, offered: false }];

afterEach(() => setLanguage('en'));

// Rule: each error the domain finds has its line.
test('every error of a typed value has its words', () => {
  const song = { title: '', artist: 'x'.repeat(201), key: '', tags: Array.from({ length: 11 }, (_, index) => `t${index}`), privateNote: '', format: 'tabs', notation: 'czech', text: '', source: '', video: 'x' };
  assert.deepEqual(songFieldErrors(/** @type {any} */ (song)).map((error) => [error.field, fieldErrorText(error)]), [
    ['title', 'Enter a title.'], ['artist', 'Too long: 201 characters, at most 200.'], ['tags', 'At most 10 tags.'],
    ['format', 'Choose a format.'], ['notation', 'Choose a notation.'], ['video', 'Not a YouTube link.'],
  ]);
  assert.equal(fieldErrorText(setlistNameErrors('')[0]), 'Enter a name.');
  assert.equal(fieldErrorText(setlistSongsError(530)), 'Too many songs: 530, at most 500.');
  assert.equal(fieldErrorText(roomNameError('x'.repeat(41))), 'Too long: 41 characters, at most 40.');
  assert.equal(fieldErrorText(pinError('482')), 'Enter the 4 digits of the PIN.');
  assert.equal(fieldErrorText(nicknameError('')), 'Enter a nickname.');
  assert.equal(fieldErrorText(null), null);
});

// Rules (Song list; Backup reminder): "1 song", "5 songs"; "1 day ago", "42 days ago".
test('a count is singular for one', () => {
  assert.deepEqual([0, 1, 5].map((count) => t('common.songs', { count })), ['0 songs', '1 song', '5 songs']);
  assert.deepEqual([0, 1, 2].map((count) => t('common.setlists', { count })), ['0 setlists', '1 setlist', '2 setlists']);
  assert.deepEqual([1, 42].map((count) => t('backup.last', { count })), ['Last backup: 1 day ago', 'Last backup: 42 days ago']);
});

// Rule: today, tomorrow, a day of this year, another year; in 24 hours, also just after midnight.
test('a day and time in a sentence', () => {
  assert.equal(dayAndTime(at(2026, 11, 15, 0, 4), NOW), 'today at 00:04');
  assert.equal(dayAndTime(at(2026, 11, 16, 18, 4), NOW), 'tomorrow at 18:04');
  assert.equal(dayAndTime(at(2026, 11, 12, 18, 4), NOW), '12 December at 18:04');
  assert.equal(dayAndTime(at(2025, 11, 12, 8, 5), NOW), '12 December 2025 at 08:05');
  assert.equal(dayAndTime(at(2027, 0, 1, 18, 4), new Date(2026, 11, 31, 18, 4)), 'tomorrow at 18:04');
  assert.equal(dayAndTime(at(2027, 0, 2, 18, 4), new Date(2026, 11, 31, 18, 4)), '2 January 2027 at 18:04');
});

// UX (sync.md, Version details): today, yesterday, an earlier day of this year, another year.
test('the time of a version', () => {
  assert.equal(versionTime(at(2026, 11, 15, 18, 4), NOW), 'today 18:04');
  assert.equal(versionTime(at(2026, 11, 14, 21, 10), NOW), 'yesterday 21:10');
  assert.equal(versionTime(at(2026, 11, 12, 8, 5), NOW), '12 December 08:05');
  assert.equal(versionTime(at(2025, 11, 12, 18, 4), NOW), '12 December 2025 18:04');
  assert.equal(versionTime(at(2025, 11, 31, 23, 0), new Date(2026, 0, 1, 9)), 'yesterday 23:00');
});

// Rule: dates follow the language shown, from the change on.
test('the dates follow the language', async () => {
  assert.equal(shortDate(at(2026, 11, 12)), '12 Dec 2026');
  await setLanguage('sk', LANGUAGES);
  assert.equal(dayAndTime(at(2026, 11, 15, 18, 4), NOW), 'dnes o 18:04');
  assert.equal(dayAndTime(at(2026, 11, 12, 8, 5), NOW), '12. decembra o 08:05');
  assert.doesNotMatch(shortDate(at(2026, 11, 12)), /Dec/);
});
