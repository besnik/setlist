// The rules of a song's fields (product spec songs.md, "Manage songs (M005)": Song form,
// Saved on the device, Security): cleaning one-line fields, the errors that stop a
// save, and the check of a record read from storage (domain/song-fields.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONG_FIELD_LIMITS, cleanFields, cleanLine, cleanNote, fieldsOf, sameFields, songFieldErrors, validateSong } from '../../../app/src/domain/song-fields.js';
import { SAMPLE_SONGS } from '../../../app/src/data/sample-songs.js';
import { routeOf, songHash } from '../../../app/src/ui/routes.js';
import { ATTACK_FIELDS, ATTACK_ID, ATTACK_TEXTS } from '../attack-strings.js';

const fields = (changes = {}) => ({ title: 'Song', artist: '', key: '', tags: [], privateNote: '', format: 'plain', notation: 'german', text: '', source: '', video: '', ...changes });
const record = (changes = {}) => ({
  id: '3f2a91c4-0000-4000-8000-000000000000', title: 'Song', artist: 'Band', key: 'Am', text: 'Am\nla la',
  format: 'plain', notation: 'german', createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z', ...changes,
});

// Rule (Song form): one-line fields are trimmed, a tab or a line break inside becomes
// one space, invisible control characters are removed; visible characters stay.
test('cleanLine trims, turns tabs and line breaks into spaces and removes invisible characters', () => {
  assert.equal(cleanLine('  Amazing Grace \t'), 'Amazing Grace');
  assert.equal(cleanLine('Amazing\tGrace'), 'Amazing Grace');
  assert.equal(cleanLine('Amazing\r\nGrace\nnow\rthen'), 'Amazing Grace now then');
  assert.equal(cleanLine('A\u0000m\u0007\u001B\u007F'), 'Am');
  assert.equal(cleanLine('﻿Tichá​ noc'), 'Tichá noc');
  assert.equal(cleanLine('‮evil‬ ‎‏⁦x⁩؜'), 'evil x');
  assert.equal(cleanLine('Pieseň 🎸 <b>&</b> "x"'), 'Pieseň 🎸 <b>&</b> "x"');
  assert.equal(cleanLine(' \t\n '), '');
});

// Rule (Song form): the title is required ("Enter a title."); empty or only spaces counts as empty.
test('an empty title stops the save', () => {
  assert.deepEqual(songFieldErrors(fields({ title: '' })), [{ field: 'title', message: 'Enter a title.' }]);
  assert.deepEqual(songFieldErrors(fields({ title: '   ' })), [{ field: 'title', message: 'Enter a title.' }]);
  assert.deepEqual(songFieldErrors(fields()), []);
});

// Rule (Song form): every field at its maximum is saved; one character more shows
// "Too long: N characters, at most M."; an emoji counts as 2.
test('each field may be as long as its maximum and no longer', () => {
  // The video must be a YouTube link: a link padded with a long query.
  const filler = (field, length) => (field === 'video' ? `https://youtu.be/dQw4w9WgXcQ?si=${'x'.repeat(length - 32)}` : 'x'.repeat(length));
  // The limits of the tags are tested below.
  for (const [field, max] of Object.entries(SONG_FIELD_LIMITS).filter(([field]) => field !== 'tag' && field !== 'tags')) {
    assert.equal(filler(field, max).length, max);
    assert.deepEqual(songFieldErrors(fields({ [field]: filler(field, max) })), [], `${field} at ${max}`);
    assert.deepEqual(songFieldErrors(fields({ [field]: filler(field, max + 1) })), [{ field, message: `Too long: ${max + 1} characters, at most ${max}.` }], `${field} at ${max + 1}`);
  }
  assert.deepEqual(songFieldErrors(fields({ title: `${'x'.repeat(199)}🎸` })), [{ field: 'title', message: 'Too long: 201 characters, at most 200.' }]);
  assert.deepEqual(SONG_FIELD_LIMITS, { title: 200, artist: 200, key: 20, tag: 30, tags: 10, privateNote: 1000, source: 100, video: 300, text: 50000 });
});

// Rules (Song tags, M203): at most 10 tags ("At most 10 tags.") of at most 30
// characters ("Too long: 34 characters, at most 30."), one message on the field `tags`,
// in the order of the form (after Key); the count is told first.
test('the tags stop a save past 10 tags or 30 characters', () => {
  const ten = Array.from({ length: 10 }, (_, i) => `tag ${i}`);
  assert.deepEqual(songFieldErrors(fields({ tags: ten })), []);
  assert.deepEqual(songFieldErrors(fields({ tags: [...ten, 'more'] })), [{ field: 'tags', message: 'At most 10 tags.' }]);
  assert.deepEqual(songFieldErrors(fields({ tags: ['x'.repeat(30)] })), []);
  assert.deepEqual(songFieldErrors(fields({ tags: ['ok', 'x'.repeat(34)] })), [{ field: 'tags', message: 'Too long: 34 characters, at most 30.' }]);
  assert.deepEqual(songFieldErrors(fields({ tags: [...ten, 'x'.repeat(34)] })), [{ field: 'tags', message: 'At most 10 tags.' }]);
  assert.deepEqual(
    songFieldErrors(fields({ title: '', key: 'x'.repeat(21), tags: ['x'.repeat(31)], format: 'tabs' })).map((error) => error.field),
    ['title', 'key', 'tags', 'format'],
  );
});

// Rules (Song tags): the tags are cleaned and sorted when saved; the form opened on a
// song without tags has none; a change of their order alone is no change.
test('the tags are cleaned on save and compare without their order', () => {
  assert.deepEqual(cleanFields(fields({ tags: ['  slow \t dance ', 'Folk', 'folk', '', 'Christmas'] })).tags, ['Christmas', 'Folk', 'slow dance']);
  assert.deepEqual(fieldsOf(record()).tags, []);
  assert.deepEqual(fieldsOf(record({ tags: ['folk'] })).tags, ['folk']);
  assert.equal(sameFields(fields({ tags: ['b', 'a'] }), fields({ tags: ['a', 'b'] })), true);
  assert.equal(sameFields(fields({ tags: ['Folk'] }), fields({ tags: ['folk'] })), false);
  assert.equal(sameFields(fields({ tags: ['a'] }), fields({ tags: ['a', 'b'] })), false);
});

// Rules (Song tags; Saved on the device): a missing list is no tags; the list is
// cleaned, without repeats and sorted; no tags are left out; not a list of texts, more
// than 10 or a tag over 30 after cleaning is a damaged record.
test('a stored song keeps its tags cleaned and sorted, and broken tags are damage', () => {
  assert.equal('tags' in validateSong(record()), false);
  assert.equal('tags' in validateSong(record({ tags: [] })), false);
  assert.equal('tags' in validateSong(record({ tags: [' ', ''] })), false);
  assert.deepEqual(validateSong(record({ tags: ['slow', ' Folk ', 'FOLK', 'Čaj', 'cab'] })).tags, ['cab', 'Čaj', 'Folk', 'slow']);
  assert.deepEqual(validateSong(record({ tags: Array.from({ length: 12 }, (_, i) => (i < 10 ? `t${i}` : 'T0')) })).tags.length, 10);
  assert.deepEqual(validateSong(record({ tags: [`${'x'.repeat(30)}  `] })).tags, ['x'.repeat(30)]);
  for (const tags of ['folk', [1], [null], { 0: 'folk' }, Array.from({ length: 11 }, (_, i) => `t${i}`), ['x'.repeat(31)]]) {
    assert.equal(validateSong(record({ tags })), null, JSON.stringify(tags));
  }
});

// Rule (Song form): the format takes two values and the notation three; nothing else is saved.
// Errors come in the order of the form's fields.
test('only the allowed format and notation are saved; errors follow the field order', () => {
  for (const format of ['plain', 'chordpro']) assert.deepEqual(songFieldErrors(fields({ format })), []);
  for (const notation of ['international', 'german', 'unknown']) assert.deepEqual(songFieldErrors(fields({ notation })), []);
  assert.deepEqual(
    songFieldErrors(fields({ title: '', key: 'x'.repeat(21), format: 'tabs', notation: 'czech', source: 'x'.repeat(101), video: 'x' })).map((error) => error.field),
    ['title', 'key', 'format', 'notation', 'source', 'video'],
  );
});

// Rule (Video link, T-095): the form refuses a video that is not a YouTube link the app
// can read; an empty field is always fine. A too long text gets only the length message.
test('a video that is not a YouTube link stops the save', () => {
  const notLink = [{ field: 'video', message: 'Not a YouTube link.' }];
  for (const video of ['x', 'https://vimeo.com/123', 'https://www.youtube.com/playlist?list=PL1', 'javascript:alert(1)', 'youtu.be/short', '"><img src=x onerror=alert(1)>']) {
    assert.deepEqual(songFieldErrors(fields({ video })), notLink, video);
  }
  for (const video of ['', 'https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=PL1', 'youtube.com/shorts/dQw4w9WgXcQ']) {
    assert.deepEqual(songFieldErrors(fields({ video })), [], video);
  }
  assert.deepEqual(songFieldErrors(fields({ video: 'x'.repeat(301) })), [{ field: 'video', message: 'Too long: 301 characters, at most 300.' }]);
});

// Rule (Saved on the device): a valid record is read as a Song with only the fields of the type.
test('validateSong returns a valid record as a Song', () => {
  assert.deepEqual(validateSong(record()), record());
  assert.deepEqual(validateSong(record({ source: 'akordy.sk', importedAt: '2026-11-20' })), record({ source: 'akordy.sk', importedAt: '2026-11-20' }));
  assert.deepEqual(validateSong(record({ video: 'https://youtu.be/dQw4w9WgXcQ' })), record({ video: 'https://youtu.be/dQw4w9WgXcQ' }));
  assert.deepEqual(validateSong(record({ extra: 'x' })), record(), 'unknown fields are left out');
  assert.deepEqual(validateSong(record({ title: '', text: 'x'.repeat(50000) })), record({ title: '', text: 'x'.repeat(50000) }));
  const stored = record();
  validateSong(stored).title = 'changed';
  assert.equal(stored.title, 'Song', 'the record is not changed');
});

// Rule (Saved on the device): a damaged record (wrong type, longer than its maximum,
// missing id, a date that is not one) is left out.
test('validateSong rejects a damaged record', () => {
  for (const damaged of [null, undefined, 'song', 42, []]) assert.equal(validateSong(damaged), null, String(damaged));
  const cases = {
    id: [undefined, '', 7, 'x'.repeat(101), 'a\uD800', '\uDC00a'],
    title: [undefined, 1, null, 'x'.repeat(201)],
    artist: [undefined, false, 'x'.repeat(201)],
    key: [undefined, ['Am'], 'x'.repeat(21)],
    text: [undefined, {}, 'x'.repeat(50001)],
    source: [null, 1, 'x'.repeat(101)],
    video: [null, 1, ['https://youtu.be/dQw4w9WgXcQ'], 'x'.repeat(301)],
    importedAt: [null, '2026-13-45', '20.11.2026', 20261120],
    createdAt: [undefined, '', 'yesterday', '2026-11-28', 1764322200000],
    updatedAt: [undefined, '2026-02-30T25:00:00.000Z', 'x'],
  };
  for (const [field, values] of Object.entries(cases)) {
    for (const value of values) assert.equal(validateSong(record({ [field]: value })), null, `${field}: ${JSON.stringify(value)}`);
  }
});

// Rule (Saved on the device): an id of at most 100 characters is kept as it is, and an
// address can hold it (ui/routes.js).
test('validateSong keeps every id an address can hold', () => {
  for (const id of ['x'.repeat(100), 'a/b?c#d%', 'pieseň 🎸']) {
    assert.equal(validateSong(record({ id }))?.id, id);
    assert.deepEqual(routeOf(songHash(id)), { screen: 'song', id });
  }
});

// Rule (Saved on the device, Song format): only a missing or unknown format or
// notation is not damage; they get the fallbacks `plain` and `unknown`.
test('validateSong gives an unknown format and notation their fallbacks', () => {
  const { format, notation, ...rest } = record();
  assert.deepEqual(validateSong(rest), record({ format: 'plain', notation: 'unknown' }));
  assert.deepEqual(validateSong(record({ format: 'ChordPro', notation: 7 })), record({ format: 'plain', notation: 'unknown' }));
  assert.deepEqual(validateSong(record({ format: 'chordpro', notation: 'unknown' })), record({ format: 'chordpro', notation: 'unknown' }));
});

// Rule (Security, T-095): storage checks only the type and the length of the video; a
// text that is not a YouTube link is kept as written (the Song view shows no video).
test('validateSong keeps a video that is not a YouTube link', () => {
  for (const video of ['', 'not a link', 'https://vimeo.com/123', 'javascript:alert(1)<a href="javascript:alert(2)">x</a>', 'x'.repeat(300)]) {
    assert.deepEqual(validateSong(structuredClone(record({ video }))), record({ video }), video);
  }
});

// Rule (Transpose, T-098): the transposition is a whole number from −11 to +11; 0, a
// missing or a bad value counts as 0 and is left out — never a damaged song.
test('validateSong keeps a transposition from −11 to +11 and drops 0 or a bad one', () => {
  for (const shift of [1, -1, 11, -11, 5]) assert.deepEqual(validateSong(record({ transpose: shift })), record({ transpose: shift }), String(shift));
  for (const shift of [0, -0, 12, -12, 1.5, '3', null, Number.NaN, true]) {
    assert.deepEqual(validateSong(record({ transpose: shift })), record(), JSON.stringify(shift));
  }
});

// Rule (Security): a record read from storage keeps its values as written, the attack
// strings of the sweep (e2e/attack-strings.spec.js) in every field and the id included —
// no sanitizer. structuredClone copies the record as IndexedDB does.
test('validateSong keeps attack strings in every field as written', () => {
  for (const [format, text] of Object.entries(ATTACK_TEXTS)) {
    for (const id of [record().id, ATTACK_ID]) {
      const stored = record({ id, ...ATTACK_FIELDS, text, format });
      assert.deepEqual(validateSong(structuredClone(stored)), stored, `${format}, id ${id}`);
    }
  }
});

// Rule (Song tags, Sample songs, M203): the English songs `English`, the Slovak ones
// `Slovak`, the Czech ones `Czech`, the folk songs also `folk`, Tichá noc and Narodil se Kristus Pán also `Christmas`.
test('the sample songs have their tags', () => {
  assert.deepEqual(Object.fromEntries(SAMPLE_SONGS.map((song) => [song.title, song.tags])), {
    'Amazing Grace': ['English'],
    'House of the Rising Sun': ['English', 'folk'],
    Greensleeves: ['English', 'folk'],
    'When the Saints Go Marching In': ['English'],
    'A od Prešova': ['folk', 'Slovak'],
    'Tichá noc': ['Christmas', 'Slovak'],
    'Tancuj, tancuj, vykrúcaj': ['folk', 'Slovak'],
    Shenandoah: ['English', 'folk'],
    'Oh! Susanna': ['English'],
    'Teče voda, teče': ['Czech', 'folk'],
    'Narodil se Kristus Pán': ['Christmas', 'Czech'],
  });
});

// Rule (Sample songs): every sample song, with the times of the first start, is a valid song.
test('the sample songs are valid songs', () => {
  const now = new Date().toISOString();
  for (const song of SAMPLE_SONGS) {
    const stored = { ...song, createdAt: now, updatedAt: now };
    assert.deepEqual(validateSong(stored), stored, song.title);
  }
});

// Rule (Edit): a save without changes after cleaning (a space at the end of the title,
// no source stored but an empty field, CRLF line breaks) keeps the song as it was, so
// the edited time stays; a real change is seen.
test('a form that changed nothing after cleaning is the same as the song it opened with', () => {
  const song = record({ source: undefined, text: 'Am\r\nla la' });
  const opened = fieldsOf(song);
  assert.equal(opened.source, '');
  assert.equal(opened.text, 'Am\nla la');
  assert.equal(sameFields(cleanFields({ ...opened, title: 'Song  ', key: ' Am\t', video: ' \t' }), opened), true);
  assert.equal(sameFields(cleanFields({ ...opened, title: 'Song 2' }), opened), false);
  assert.equal(sameFields({ ...opened, notation: 'international' }, opened), false);
  assert.equal(sameFields({ ...opened, text: `${opened.text}\n` }, opened), false);
});

// Rules (Private note, T-232): plain text of any lines; the line breaks stay, spaces
// around it and invisible characters go; the length counts the cleaned note.
test('the private note keeps its line breaks and loses invisible characters', () => {
  assert.equal(cleanNote(' \n capo 3\r\n\r\nslow\rend \n'), 'capo 3\n\nslow\nend');
  assert.equal(cleanNote('a\tb\u0000c\u202Ed\u200B'), cleanLine('a\tb\u0000c\u202Ed\u200B'));
  assert.equal(cleanNote(' \n\t\r\n '), '');
  assert.equal(cleanFields(fields({ privateNote: ' capo 3 \n' })).privateNote, 'capo 3');
  assert.equal(sameFields(fields({ privateNote: 'capo 3' }), fields({ privateNote: 'capo 3' })), true);
  assert.equal(sameFields(fields({ privateNote: 'capo 3' }), fields({ privateNote: 'capo 4' })), false);
});

test('a stored private note is optional text of at most 1000 characters', () => {
  assert.equal('privateNote' in validateSong(record()), false);
  assert.equal(validateSong(record({ privateNote: 'a\nb' })).privateNote, 'a\nb');
  assert.equal(fieldsOf(record()).privateNote, '');
  assert.equal(fieldsOf(record({ privateNote: 'a\nb' })).privateNote, 'a\nb');
  for (const privateNote of [1, null, ['a'], {}, 'x'.repeat(1001)]) {
    assert.equal(validateSong(record({ privateNote })), null, JSON.stringify(privateNote));
  }
});
