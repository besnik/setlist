// Tag filter (product spec songs.md, "Song tags" — Filter by a tag; setlists.md, Choose
// songs): the row of chips of components/tag-filter.js — none without tags, one toggle
// button per tag with its key, the tag that is on pressed, every tag shown as text —
// and the query after a tap (domain/song-search.js, toggleTag: one tag on at a time; a
// second tap turns it off).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagFilter } from '../../../app/src/ui/components/tag-filter.js';
import { toggleTag } from '../../../app/src/domain/song-search.js';
import { songsView } from '../../../app/src/ui/views/songs-view.js';
import { songPickerView } from '../../../app/src/ui/views/song-picker-view.js';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { libraryTags } from '../../../app/src/domain/song-tags.js';
import { ATTACK_FIELDS } from '../attack-strings.js';

const tags = libraryTags([
  { id: 'a', title: 'A', artist: '', tags: ['Folk', 'Slovak'] },
  { id: 'b', title: 'B', artist: '', tags: ['Christmas', 'Folk'] },
  { id: 'c', title: 'C', artist: '', tags: ['folk'] },
]);
const chips = (markup) => [...markup.matchAll(/<button\s+class="tag-pill tag-filter__chip" type="button" data-action="tag-filter" data-item="([^"]*)" aria-pressed="(true|false)">([^<]*)<\/button>/g)]
  .map(([, key, pressed, name]) => [key, pressed, name]);

// Rule (Filter by a tag): given no song has a tag, there is no row.
test('a songbook without tags has no row', () => {
  assert.equal(String(tagFilter([], '')), '');
});

// Rules (Filter by a tag; What a tag is): every tag of the songbook once, sorted, in the
// spelling used by the most songs; the tag that is on is pressed.
test('one chip per tag, sorted, the tag that is on pressed', () => {
  const markup = String(tagFilter(tags, 'folk'));
  assert.match(markup, /^<div class="tag-filter" role="group" aria-label="Filter by tag">/);
  assert.deepEqual(chips(markup), [
    ['christmas', 'false', 'Christmas'],
    ['folk', 'true', 'Folk'],
    ['slovak', 'false', 'Slovak'],
  ]);
  assert.deepEqual(chips(String(tagFilter(tags, ''))).map(([, pressed]) => pressed), ['false', 'false', 'false']);
});

// Security (ADR P-0004): a tag is user text — shown as text, never as markup.
test('tags are shown as text', () => {
  for (const field of Object.values(ATTACK_FIELDS)) {
    const markup = String(tagFilter([{ tag: field, key: field, count: 1 }], ''));
    assert.ok(markup.includes(`aria-pressed="false">${escapeHtml(field)}</button>`));
    assert.doesNotMatch(markup, /<(script|img|svg|iframe|b)\b/i);
  }
});

// Rule (Filter by a tag): at most one tag is on; another chip moves the filter there;
// the chip that is on turns it off; the search text stays.
test('a tap turns a tag on, moves it, or turns it off', () => {
  const on = toggleTag({ text: 'am', tag: '' }, 'folk');
  assert.deepEqual(on, { text: 'am', tag: 'folk' });
  assert.deepEqual(toggleTag(on, 'slovak'), { text: 'am', tag: 'slovak' });
  assert.deepEqual(toggleTag(on, 'folk'), { text: 'am', tag: '' });
});

// Rules (Filter by a tag; Search by tag; Tags in the song picker): the row sits in the
// list top bar below the search field on the Songs screen (with the tag kept on) and in
// the picker (always off); the placeholder names the tags.
test('the row on the Songs screen and in the song picker', () => {
  const songs = [{ id: 'a', title: 'A', artist: '', key: '', tags: ['Folk'] }];
  const screen = String(songsView({ songs, shown: songs, query: { text: '', tag: 'folk' }, tags, version: null }));
  assert.match(screen, /placeholder="Search title, artist, tag"[\s\S]*<div class="tag-filter"[\s\S]*<\/div>\s*<\/div>\s*<dialog/);
  assert.deepEqual(chips(screen).find(([key]) => key === 'folk'), ['folk', 'true', 'Folk']);
  assert.match(screen, /<p class="page-header__count" id="song-count">1 of 1<\/p>/);

  const picker = String(songPickerView({ setlist: { id: 's', name: 'Gig', songIds: [] }, songs, shown: songs, tags, checked: new Set() }));
  assert.match(picker, /placeholder="Search title, artist, tag"[\s\S]*<div class="tag-filter"/);
  assert.deepEqual(chips(picker).map(([, pressed]) => pressed), ['false', 'false', 'false']);
  assert.doesNotMatch(String(songsView({ songs, shown: songs, query: { text: '', tag: '' }, version: null })), /tag-filter/);
});
