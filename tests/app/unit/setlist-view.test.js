// Setlist screen (product spec setlists.md, Setlist, and Security in Saved on the
// device): the pure markup — the back button, the name as the heading with the song
// count, the songs in order with their positions, title, artist and key chip, each a
// link to its Song view, the empty state, no tab bar, and every name shown as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { setlistView } from '../../../app/src/ui/views/setlist-view.js';
import { ATTACK_FIELDS } from '../attack-strings.js';

const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };
const setlist = (name, songIds = []) => ({ id: 'friday', name, songIds, ...times });
const song = (id, title, artist = '', key = '') => ({ id, title, artist, key });

// Rules (Open and close, Content): the back button "Back to setlists" comes first,
// then the name as the heading and the count below it; no tab bar.
test('the back button, the heading and the count', () => {
  const songs = [song('a', 'Amazing Grace', 'Traditional', 'G'), song('b', 'Greensleeves')];
  const markup = String(setlistView({ setlist: setlist('Friday gig', ['a', 'b']), songs }));
  assert.match(markup, /^\s*<button class="back-button" type="button" data-action="back" aria-label="Back to setlists" title="Back to setlists">/);
  assert.match(markup, /<h1 class="setlist-header__name">Friday gig<\/h1>\s*<p class="setlist-header__count">2 songs<\/p>/);
  assert.match(String(setlistView({ setlist: setlist('One'), songs: [songs[0]] })), /setlist-header__count">1 song</);
  assert.doesNotMatch(markup, /tab-bar/);
});

// Rule (Content): the songs in the given order, each with its position, title, artist
// ("Unknown artist" when empty) and the key chip only when it has a key; each row
// links to the song's Song view.
test('the rows show position, title, artist and key, and link to the Song view', () => {
  const songs = [song('x/1', 'Zebra', 'Band', 'Em'), song('a', 'Alpha'), song('m', 'Middle', '', 'C')];
  const markup = String(setlistView({ setlist: setlist('Gig'), songs }));
  const rows = [...markup.matchAll(/<a class="song-row" href="([^"]*)">\s*<span class="song-row__position">(\d+)<\/span>[\s\S]*?song-row__title">([^<]*)<[\s\S]*?song-row__artist">([^<]*)<\/div>\s*<\/div>\s*(?:<span class="key-chip">([^<]*)<\/span>)?/g)]
    .map((m) => [m[1], m[2], m[3], m[4], m[5] ?? '']);
  assert.deepEqual(rows, [
    ['#/song/x%2F1', '1', 'Zebra', 'Band', 'Em'],
    ['#/song/a', '2', 'Alpha', 'Unknown artist', ''],
    ['#/song/m', '3', 'Middle', 'Unknown artist', 'C'],
  ]);
  assert.match(markup, /<ol class="song-list">/);
});

// Rule (Content): a setlist without songs shows the empty state instead of the list.
test('an empty setlist shows the empty state', () => {
  const markup = String(setlistView({ setlist: setlist('Empty'), songs: [] }));
  assert.match(markup, /setlist-header__count">0 songs</);
  assert.match(markup, /<p class="empty-state">No songs yet. Tap Add songs to choose some.<\/p>/);
  assert.doesNotMatch(markup, /song-list/);
});

// Rule (Security): the setlist name and the song fields are shown as plain text.
test('the setlist name and the songs are shown as text', () => {
  for (const attack of Object.values(ATTACK_FIELDS)) {
    const markup = String(setlistView({ setlist: setlist(attack), songs: [song(attack, attack, attack, 'G')] }));
    assert.ok(markup.includes(`<h1 class="setlist-header__name">${escapeHtml(attack)}</h1>`), attack);
    const list = /<ol class="song-list">([\s\S]*)<\/ol>/.exec(markup)[1];
    assert.doesNotMatch(list, /<(?!\/?(li|div|a|span)\b)/, attack);
    assert.ok(list.includes(`<div class="song-row__title">${escapeHtml(attack)}</div>`), attack);
  }
});

// Rule (Setlist: Add songs and Edit): below the heading, an Add songs link (accent,
// with the plus) opens the song picker and an Edit link opens the Edit setlist screen,
// the setlist's id encoded.
test('the Add songs and Edit links open the song picker and the Edit setlist screen', () => {
  const markup = String(setlistView({ setlist: { ...setlist('Gig'), id: 'a/b' }, songs: [] }));
  assert.match(markup, /<\/header>\s*<div class="setlist-actions">\s*<a class="pill-button pill-button--accent" href="#\/setlist\/a%2Fb\/add"><svg [^>]*aria-hidden="true">[\s\S]*?<\/svg>Add songs<\/a>\s*<a class="pill-button pill-button--plain" href="#\/setlist\/a%2Fb\/edit">Edit<\/a>/);
});
