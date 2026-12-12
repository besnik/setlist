// The draft of the song form (product spec songs.md, "Manage songs (M005)": Simpler
// leave): one draft in the app, given back only to its own form and only while the
// form opens with the fields the draft was made from.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEW_FORM, draftOf, dropDraft, keepDraft } from '../../../app/src/ui/song-draft.js';

const STORED = { title: 'Amazing Grace', artist: 'Traditional', key: 'G', format: 'plain', notation: 'german', text: 'G\nAmazing grace', source: '', video: '' };
const TYPED = { ...STORED, key: 'A' };

test('the draft goes back to its own form only', () => {
  keepDraft('grace', STORED, TYPED);
  assert.equal(draftOf('other', STORED), null);
  assert.equal(draftOf(NEW_FORM, STORED), null);
  assert.deepEqual(draftOf('grace', STORED), TYPED);
  assert.deepEqual(draftOf('grace', STORED), TYPED); // still there: opening does not take it
});

test('there is at most one draft: a newer one replaces it', () => {
  keepDraft('grace', STORED, TYPED);
  keepDraft(NEW_FORM, STORED, TYPED);
  assert.equal(draftOf('grace', STORED), null);
  assert.deepEqual(draftOf(NEW_FORM, STORED), TYPED);
});

test('dropping removes only the draft of that form', () => {
  keepDraft('grace', STORED, TYPED);
  dropDraft('other');
  assert.deepEqual(draftOf('grace', STORED), TYPED);
  dropDraft('grace');
  assert.equal(draftOf('grace', STORED), null);
});

test('a song changed since the draft was made drops the draft', () => {
  keepDraft('grace', STORED, TYPED);
  assert.equal(draftOf('grace', { ...STORED, title: 'Amazing Grace (live)' }), null);
  assert.equal(draftOf('grace', STORED), null); // gone, not only hidden
});
