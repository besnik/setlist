// The rules of song tags (product spec songs.md, "Song tags", M203): the clean-up of a
// tag, the same tag, the order, the songbook's tags and their spelling, and the
// suggestions of the song form (domain/song-tags.js). The limits and the check of a
// stored record are in song-fields.test.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addTag, addTypedTags, cleanTag, libraryTags, sameTags, songTags, sortTags, spellingOf, suggestTags, tagKey } from '../../../app/src/domain/song-tags.js';

const song = (id, tags) => ({ id, title: id, artist: '', key: '', text: '', format: 'plain', notation: 'german', createdAt: '', updatedAt: '', ...(tags && { tags }) });

// Rule (What a tag is): a tag is cleaned as a one-line field and every run of spaces
// inside becomes one space; an empty one is no tag.
test('a tag is cleaned as a one-line field with one space between its words', () => {
  assert.equal(cleanTag('  slow   dance '), 'slow dance');
  assert.equal(cleanTag('slow\tdance\nnow'), 'slow dance now');
  assert.equal(cleanTag('﻿Fo​lk‮'), 'Folk');
  assert.equal(cleanTag('Slovak & Czech 🎸'), 'Slovak & Czech 🎸');
  assert.equal(cleanTag(' \t '), '');
});

// Rule (What a tag is): two tags are the same tag ignoring letter case and accents;
// `ß` counts as `ss` (M312).
test('the same tag ignores letter case and accents', () => {
  assert.equal(tagKey('Folk'), tagKey('folk'));
  assert.equal(tagKey('FOLK'), tagKey('folk'));
  assert.equal(tagKey('ľudovky'), tagKey('ludovky'));
  assert.equal(tagKey('Spaß'), tagKey('Spass'));
  assert.notEqual(tagKey('folk'), tagKey('folks'));
});

// Rules (What a tag is): sorted as the songs (letters, ignoring letter case; accented
// letters with their base letter); a song never has the same tag twice, the first is
// kept; empty tags are dropped.
test('a song keeps its tags cleaned, once each and sorted', () => {
  assert.deepEqual(sortTags(['slow', 'Christmas', 'čaj', 'Cab', 'folk']), ['Cab', 'čaj', 'Christmas', 'folk', 'slow']);
  assert.deepEqual(songTags(['folk', ' Folk ', 'FOLK', '', '  ', 'Christmas']), ['Christmas', 'folk']);
  assert.deepEqual(songTags(['ľudovky', 'ludovky']), ['ľudovky']);
  assert.deepEqual(songTags(['Spaß', 'Spass']), ['Spaß']);
  assert.deepEqual(songTags([]), []);
  const input = ['b', 'a'];
  songTags(input);
  assert.deepEqual(input, ['b', 'a']);
});

// Rule (import-export.md, same content): tags compare as written, the order not counted.
test('the same tags compare as written without their order', () => {
  assert.equal(sameTags(['a', 'b'], ['b', 'a']), true);
  assert.equal(sameTags([], []), true);
  assert.equal(sameTags(['Folk'], ['folk']), false);
  assert.equal(sameTags(['a'], ['a', 'b']), false);
});

// Rule (What a tag is): the songbook lists a tag once, in the spelling the most songs
// use (a tie: the spelling that sorts first), sorted; each song keeps its own.
test('the songbook lists each tag once in its most used spelling', () => {
  const songs = [song('1', ['Folk', 'slow']), song('2', ['folk']), song('3', ['folk', 'Christmas']), song('4'), song('5', ['Slow'])];
  assert.deepEqual(libraryTags(songs), [
    { tag: 'Christmas', key: 'christmas', count: 1 },
    { tag: 'folk', key: 'folk', count: 3 },
    { tag: 'slow', key: 'slow', count: 2 }, // a tie: the spelling that sorts first
  ]);
  assert.deepEqual(libraryTags([]), []);
  assert.deepEqual(songs[0].tags, ['Folk', 'slow']);
});

// Rule (What a tag is): a tag added in the form gets the spelling already used; a new
// tag is cleaned.
test('an added tag gets the spelling the songbook already uses', () => {
  const songs = [song('1', ['Folk']), song('2', ['Folk']), song('3', ['folk'])];
  assert.equal(spellingOf('folk', songs), 'Folk');
  assert.equal(spellingOf('  FOLK ', songs), 'Folk');
  assert.equal(spellingOf('  slow   dance ', songs), 'slow dance');
  assert.equal(spellingOf('Folk', []), 'Folk');
});

// Rule (Tags in the song form): for a typed text, the songbook's tags that contain it
// (ignoring letter case and accents), at most 6, sorted, without the song's tags; for an
// empty input the most used ones (at most 6); none when the songbook has no tags.
test('the form suggests the songbook tags that contain the text, or the most used', () => {
  const songs = [
    song('1', ['folk', 'Slovak', 'slow']), song('2', ['folk', 'Slovak']), song('3', ['folk', 'Ľudovky']),
    song('4', ['a', 'b', 'c', 'd', 'e']), song('5', ['English']),
  ];
  assert.deepEqual(suggestTags('LO', songs, []), ['Slovak', 'slow']);
  assert.deepEqual(suggestTags(' lud ', songs, []), ['Ľudovky']);
  assert.deepEqual(suggestTags('lo', songs, ['SLOW']), ['Slovak']);
  assert.deepEqual(suggestTags('zzz', songs, []), []);
  assert.deepEqual(suggestTags('', songs, []), ['folk', 'Slovak', 'a', 'b', 'c', 'd']);
  assert.deepEqual(suggestTags('', songs, ['folk']), ['Slovak', 'a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(suggestTags('', [song('1')], []), []);
  assert.deepEqual(suggestTags('e', songs, []), ['e', 'English']);
});

// Rules (Tags in the song form; What a tag is): a typed tag is added cleaned, in the
// songbook's spelling and its sorted place; the same tag or an empty one changes
// nothing (the input empties); an 11th tag or one over 30 characters is not added and
// gets its message.
test('the form adds a typed tag within the limits', () => {
  const songs = [song('1', ['Folk', 'Slovak']), song('2', ['Folk'])];
  assert.deepEqual(addTag(['Slovak'], '  folk ', songs), { tags: ['Folk', 'Slovak'], error: null });
  assert.deepEqual(addTag(['b'], ' slow   dance ', songs), { tags: ['b', 'slow dance'], error: null });
  assert.deepEqual(addTag(['Folk'], 'FOLK', songs), { tags: ['Folk'], error: null });
  assert.deepEqual(addTag(['Folk'], '  ', songs), { tags: ['Folk'], error: null });
  assert.deepEqual(addTag([], 'x'.repeat(30), []), { tags: ['x'.repeat(30)], error: null });
  assert.deepEqual(addTag([], 'x'.repeat(31), []), { tags: [], error: { code: 'too-long', length: 31, max: 30 } });
  const ten = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  assert.deepEqual(addTag(ten, 'k', []), { tags: ten, error: { code: 'too-many-tags', max: 10 } });
  assert.deepEqual(addTag(ten, 'A', []), { tags: ten, error: null });
});

// Rules (Tags in the song form): a typed comma adds each part before it as Add does; the
// first part not taken stays in the input with the rest, without a comma that ends the
// text, and its message shows; a text without a comma stays as typed.
test('the form adds the tags before a typed comma', () => {
  const songs = [song('1', ['Folk'])];
  assert.deepEqual(addTypedTags(['b'], 'folk,ballad,', songs), { tags: ['b', 'ballad', 'Folk'], text: '', error: null });
  assert.deepEqual(addTypedTags([], 'a, ,a,sl', []), { tags: ['a'], text: 'sl', error: null });
  assert.deepEqual(addTypedTags([], 'slow', []), { tags: [], text: 'slow', error: null });
  const nine = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
  assert.deepEqual(addTypedTags(nine, 'j,k,l,', []), { tags: [...nine, 'j'], text: 'k,l', error: { code: 'too-many-tags', max: 10 } });
  assert.deepEqual(addTypedTags([], `${'x'.repeat(31)},ok`, []), { tags: [], text: `${'x'.repeat(31)},ok`, error: { code: 'too-long', length: 31, max: 30 } });
});
