// Song picker (product spec setlists.md, Choose songs, and Security in Saved on the
// device): the pure markup — the heading with the name and the checked count, the
// search field, the checkbox rows with title, artist and key chip, the empty states,
// Cancel and Done in the bottom bar, no tab bar and no back button, and every name
// and song field shown as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { pickerFailure, songPickerView } from '../../../app/src/ui/views/song-picker-view.js';
import { ATTACK_FIELDS, ATTACK_ID } from '../attack-strings.js';

const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };
const setlist = (name) => ({ id: 'friday', name, songIds: [], ...times });
const song = (id, title, artist = '', key = '') => ({ id, title, artist, key });
const view = (state) => String(songPickerView({ setlist: setlist('Friday gig'), songs: [], shown: [], checked: new Set(), ...state }));

// Rules (Choose songs; UX): the heading, the name and count line, an empty search
// field, Cancel and Done in the bottom bar; no tab bar, no back button.
test('the heading, the count, the search field and the bottom bar', () => {
  const songs = [song('a', 'Amazing Grace')];
  const markup = view({ songs, shown: songs, checked: new Set(['a', 'gone']) });
  assert.match(markup, /<h1>Choose songs<\/h1>\s*<p class="picker-header__line" id="picker-header-line"><span class="picker-header__name">Friday gig<\/span><span class="picker-header__count"> · 2 selected<\/span><\/p>/);
  assert.match(markup, /<input class="search-field" type="search"[^>]* value="" data-action="search">/);
  assert.match(markup, /<div class="action-bar">\s*<div class="action-bar__buttons">\s*<button class="pill-button pill-button--plain" type="button" data-action="cancel" >Cancel<\/button><button class="pill-button pill-button--accent" type="button" data-action="done" >Done<\/button>/);
  assert.doesNotMatch(markup, /tab-bar|back-button/);
});

// Rule (Choose songs): each shown song is a checkbox row — the whole row a label —
// with its title, artist ("Unknown artist" when empty) and key chip; checked when it
// is in the selection.
test('the rows are checkbox rows with title, artist and key', () => {
  const songs = [song('x/1', 'Zebra', 'Band', 'Em'), song('a', 'Alpha'), song('m', 'Middle')];
  const markup = view({ songs, shown: songs.slice(0, 2), checked: new Set(['a']) });
  const rows = [...markup.matchAll(/<label class="checkbox-row">\s*<input class="checkbox-row__box" type="checkbox" data-action="toggle" data-item="([^"]*)"\s*(checked)?\s*>[\s\S]*?song-row__title">([^<]*)<[\s\S]*?song-row__artist">([^<]*)<\/div>\s*<\/div>\s*(?:<span class="key-chip">([^<]*)<\/span>)?\s*<\/label>/g)]
    .map((m) => [m[1], Boolean(m[2]), m[3], m[4], m[5] ?? '']);
  assert.deepEqual(rows, [
    ['x/1', false, 'Zebra', 'Band', 'Em'],
    ['a', true, 'Alpha', 'Unknown artist', ''],
  ]);
});

// Rule (Choose songs): "No songs yet." for an empty library, "No songs found." for a
// search with no match.
test('the empty states', () => {
  assert.match(view({}), /<p class="empty-state">No songs yet.<\/p>/);
  assert.match(view({ songs: [song('a', 'Alpha')], shown: [] }), /<p class="empty-state">No songs found.<\/p>/);
});

// Rules (Choose songs, Save fails): the message at the top is an alert; none without one.
test('the failure message', () => {
  assert.equal(String(pickerFailure(null)), '');
  assert.equal(String(pickerFailure('Too many songs: 501, at most 500.')), '<p class="failure-message picker-failure" role="alert">Too many songs: 501, at most 500.</p>');
});

// Rule (Security): the setlist name, the song fields and ids are shown as text.
test('names, song fields and ids are shown as text', () => {
  for (const attack of Object.values(ATTACK_FIELDS)) {
    const songs = [song(ATTACK_ID, attack, attack, attack)];
    const markup = String(songPickerView({ setlist: setlist(attack), songs, shown: songs, checked: new Set() }));
    assert.ok(markup.includes(`<span class="picker-header__name">${escapeHtml(attack)}</span>`), attack);
    assert.ok(markup.includes(`<div class="song-row__title">${escapeHtml(attack)}</div>`), attack);
    assert.ok(markup.includes(`data-item="${escapeHtml(ATTACK_ID)}"`), attack);
    const list = /<ul class="song-list card-list">([\s\S]*)<\/ul>/.exec(markup)[1];
    assert.doesNotMatch(list, /<(?!\/?(li|label|input|div|span)\b)/, attack);
  }
});
