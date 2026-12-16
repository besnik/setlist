// Export songs (product spec import-export.md, Export songs and "Export songs screen";
// Security): the pure markup — the heading with the checked count, the search field,
// the checkbox rows with title, artist and key chip, the empty states, Cancel and
// Export (disabled with none checked) in the bottom bar, no tab bar and no back
// button, and every song field shown as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { exportFailure, exportSongsView } from '../../../app/src/ui/views/export-songs-view.js';
import { ATTACK_FIELDS, ATTACK_ID } from '../attack-strings.js';

const song = (id, title, artist = '', key = '') => ({ id, title, artist, key });
const view = (state) => String(exportSongsView({ songs: [], shown: [], checked: new Set(), ...state }));

// Rules (Export songs; UX): the heading, "0 selected", an empty search field, Cancel
// and a disabled Export in the bottom bar; no tab bar, no back button.
test('the heading, the count, the search field and the bottom bar', () => {
  const songs = [song('a', 'Amazing Grace')];
  const markup = view({ songs, shown: songs });
  assert.match(markup, /<h1>Export songs<\/h1>\s*<p class="export-header__count" id="export-count">0 selected<\/p>/);
  assert.match(markup, /<input class="search-field" type="search"[^>]* value="" data-action="search">/);
  assert.match(markup, /<div class="action-bar">\s*<div class="action-bar__buttons">\s*<button class="pill-button pill-button--plain" type="button" data-action="cancel" >Cancel<\/button><button class="pill-button pill-button--accent" type="button" data-action="export" disabled>Export<\/button>/);
  assert.doesNotMatch(markup, /tab-bar|back-button/);
});

// Rule (Export songs): with songs checked the count shows them and Export is enabled.
test('checked songs are counted and Export is enabled', () => {
  const songs = [song('a', 'Alpha'), song('b', 'Beta')];
  const markup = view({ songs, shown: songs, checked: new Set(['a', 'b']) });
  assert.match(markup, /id="export-count">2 selected</);
  assert.match(markup, /data-action="export" >Export</);
});

// Rule (Export songs): each shown song is a checkbox row with its title, artist
// ("Unknown artist" when empty) and key chip; checked when it is in the selection.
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

// Rule (Export songs): "No songs yet." for an empty library, "No songs found." for a
// search with no match.
test('the empty states', () => {
  assert.match(view({}), /<p class="empty-state">No songs yet.<\/p>/);
  assert.match(view({ songs: [song('a', 'Alpha')], shown: [] }), /<p class="empty-state">No songs found.<\/p>/);
});

// Rule (Export songs, reading fails): the message at the top is an alert; none without one.
test('the failure message', () => {
  assert.equal(String(exportFailure(null)), '');
  assert.equal(String(exportFailure('Could not read.')), '<p class="failure-message export-failure" role="alert">Could not read.</p>');
});

// Rule (Security): the song fields and ids are shown as text.
test('song fields and ids are shown as text', () => {
  for (const attack of Object.values(ATTACK_FIELDS)) {
    const songs = [song(ATTACK_ID, attack, attack, attack)];
    const markup = view({ songs, shown: songs });
    assert.ok(markup.includes(`<div class="song-row__title">${escapeHtml(attack)}</div>`), attack);
    assert.ok(markup.includes(`data-item="${escapeHtml(ATTACK_ID)}"`), attack);
    const list = /<ul class="song-list card-list">([\s\S]*)<\/ul>/.exec(markup)[1];
    assert.doesNotMatch(list, /<(?!\/?(li|label|input|div|span)\b)/, attack);
  }
});
