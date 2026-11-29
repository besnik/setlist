// Failure message (product specs songs.md and setlists.md, "Save fails"): one alert
// with one text of a failed change for every place that saves.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_FAILURE, failureMessage } from '../../../app/src/ui/components/failure-message.js';
import { nameFailure } from '../../../app/src/ui/components/name-dialog.js';
import { editFailure } from '../../../app/src/ui/views/setlist-edit-view.js';
import { addToSetlistFailure } from '../../../app/src/ui/views/song-view.js';

test('the message is an alert with its place class and escaped text', () => {
  assert.equal(String(failureMessage('<b>Too many</b>', 'edit-failure')),
    '<p class="failure-message edit-failure" role="alert">&lt;b&gt;Too many&lt;/b&gt;</p>');
});

test('every failed change shows the same text, nothing when it did not fail', () => {
  assert.equal(SAVE_FAILURE, "Could not save the change. The device's storage is full or not available.");
  const text = "Could not save the change. The device&#39;s storage is full or not available.";
  assert.equal(String(nameFailure(true)), `<p class="failure-message name-dialog__failure" role="alert">${text}</p>`);
  assert.equal(String(editFailure(true)), `<p class="failure-message edit-failure" role="alert">${text}</p>`);
  assert.equal(String(addToSetlistFailure(true)), `<p class="failure-message add-to-setlist__failure" role="alert">${text}</p>`);
  for (const empty of [nameFailure(false), editFailure(false), addToSetlistFailure(false)]) assert.equal(String(empty), '');
});
