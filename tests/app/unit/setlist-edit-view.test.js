// Edit setlist screen view (product spec setlists.md, Edit setlist, and Security in
// Saved on the device): the header line, the rows with their buttons, the empty state,
// the failure message and the questions, with every name and id shown as plain text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setlistEditView } from '../../../app/src/ui/views/setlist-edit-view.js';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const setlist = (name, songIds = []) => ({ id: 'friday', name, songIds, ...times });
const song = (id, title, artist = '', key = '') => ({ id, title, artist, key });

// Rules (Open and close, Order and remove; UX, T-152): the top bar with the back button,
// the heading and the Rename button, then the name and the count below it, no Done; each row with its position, title, artist, no key chip and no link, and
// the row buttons naming their song (Remove first, at the start of the row, then the
// moves), the first Move up and the last Move down disabled.
test('the header and the rows with their buttons', () => {
  const songs = [song('a"1', 'Amazing Grace', 'Traditional', 'G'), song('b', 'Greensleeves', '', 'Em')];
  const markup = String(setlistEditView({ setlist: setlist('Friday gig', ['a"1', 'b']), songs, failed: false }));
  assert.match(markup, /^\s*<div class="screen-bar">\s*<button class="back-button"[^>]*data-action="back" aria-label="Back to setlist"[^]*?<\/button>\s*<h1 class="screen-bar__title">Edit setlist<\/h1>\s*<button class="round-button" type="button" data-action="rename"/);
  assert.match(markup, /<div class="screen-header" id="edit-header-line"><p class="edit-header__name">Friday gig<\/p><p class="screen-header__count">2 songs<\/p><\/div>/);
  assert.match(markup, /<ol class="song-list card-list" data-digits="1">/);
  assert.match(markup, /data-action="rename" aria-label="Rename setlist" title="Rename setlist"/);
  assert.doesNotMatch(markup, /data-action="done"|>Done<|>Cancel<\/button>\s*<\/header>/);
  assert.doesNotMatch(markup, /key-chip|<a |tab-bar|failure-message/);
  const buttons = [...markup.matchAll(/data-action="(move-up|move-down|remove)" data-song="([^"]*)"[^>]*?( disabled)?>/g)]
    .map((m) => [m[1], m[2], Boolean(m[3])]);
  assert.deepEqual(buttons, [
    ['remove', 'a&quot;1', false], ['move-up', 'a&quot;1', true], ['move-down', 'a&quot;1', false],
    ['remove', 'b', false], ['move-up', 'b', false], ['move-down', 'b', true],
  ]);
  assert.deepEqual([...markup.matchAll(/song-row__position">(\d+)</g)].map((m) => m[1]), ['1', '2']);
  assert.match(markup, /song-row__artist">Unknown artist</);
});

// Rules (Order and remove; Rename and delete; Save fails): the empty state still has
// Rename and Delete setlist; the failure message at the top; the delete question names
// the setlist; the name is plain text everywhere.
test('the empty state, the failure message and the questions', () => {
  const name = '<img src=x onerror=alert(1)>';
  const markup = String(setlistEditView({ setlist: setlist(name), songs: [], failed: true }));
  assert.match(markup, /<p class="empty-state">No songs in this setlist.<\/p>/);
  assert.match(markup, /data-action="rename"[^>]*aria-label="Rename setlist"/);
  assert.match(markup, /data-action="delete-setlist"[^>]*>Delete setlist<\/button>/);
  assert.match(markup, /<\/div>\s*<div id="edit-failure"><p class="failure-message edit-failure" role="alert">Could not save the change. The device&#39;s storage is full or not available.<\/p>/);
  assert.match(markup, /Rename setlist/);
  assert.match(markup, /Delete “&lt;img src=x onerror=alert\(1\)&gt;”\?/);
  assert.match(markup, /The songs stay in your library./);
  assert.doesNotMatch(markup, /<img/);
});
