// The tag row of the Song view (product spec songs.md, "Song tags" — Tags in the Song
// view): components/song-tags.js — no row without tags, at most 3 tags and "+N" for the
// rest, each tag a button with its key, escaped text; the row is in the Song view and
// not in play mode.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { songTags } from '../../../app/src/ui/components/song-tags.js';
import { songView } from '../../../app/src/ui/views/song-view.js';
import { stageSong } from '../../../app/src/ui/components/stage-song.js';
import { ATTACK_FIELDS } from '../attack-strings.js';

const tagButtons = (markup) => [...String(markup).matchAll(/data-action="filter-by-tag"\s+data-item="([^"]*)" data-extra="(true|false)">([^<]*)<\/button>/g)]
  .map(([, key, extra, name]) => [key, extra, name]);

// Rule: a song without tags has no row.
test('a song without tags has no row', () => {
  assert.equal(String(songTags(undefined)), '');
  assert.equal(String(songTags([])), '');
});

// Rule: up to 3 tags show and there is no "+N".
test('three tags show, with no more pill', () => {
  const markup = songTags(['Christmas', 'English', 'folk']);
  assert.deepEqual(tagButtons(markup), [['christmas', 'false', 'Christmas'], ['english', 'false', 'English'], ['folk', 'false', 'folk']]);
  assert.doesNotMatch(String(markup), /song-tags__more/);
});

// Rule: at most 3 tags show; the rest wait behind a pill "+N".
test('the tags past the third wait behind +N', () => {
  const markup = songTags(['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(tagButtons(markup).map(([, extra]) => extra), ['false', 'false', 'false', 'true', 'true']);
  assert.match(String(markup), /data-action="show-all-tags"\s+aria-label="Show 2 more tags">\+2</);
  assert.match(String(songTags(['a', 'b', 'c', 'd'])), /aria-label="Show 1 more tag">\+1</);
});

// Rule (Security): a tag is shown as plain text.
test('a tag is escaped', () => {
  for (const attack of Object.values(ATTACK_FIELDS)) {
    const markup = String(songTags([attack]));
    assert.doesNotMatch(markup, /<script|<img|<b>/i);
  }
});

// Rules: the Song view has the row; play mode does not.
test('the Song view shows the tags and play mode does not', () => {
  const song = { id: 's', title: 'T', artist: 'A', key: '', text: 'la', tags: ['folk'] };
  assert.match(String(songView(song, 16)), /class="song-tags"/);
  assert.doesNotMatch(String(songView({ ...song, tags: undefined }, 16)), /song-tags/);
  // Play mode shows the same song part without the option.
  assert.doesNotMatch(String(stageSong(song, 16)), /song-tags/);
});
