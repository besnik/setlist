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
// links to play mode at that song (M007).
test('the rows show position, title, artist and key, and link to play mode at the song', () => {
  const songs = [song('x/1', 'Zebra', 'Band', 'Em'), song('a', 'Alpha'), song('m', 'Middle', '', 'C')];
  const markup = String(setlistView({ setlist: setlist('Gig'), songs }));
  const rows = [...markup.matchAll(/<a class="song-row" href="([^"]*)">\s*<span class="song-row__position">(\d+)<\/span>[\s\S]*?song-row__title">([^<]*)<[\s\S]*?song-row__artist">([^<]*)<\/div>\s*<\/div>\s*(?:<span class="key-chip">([^<]*)<\/span>)?/g)]
    .map((m) => [m[1], m[2], m[3], m[4], m[5] ?? '']);
  assert.deepEqual(rows, [
    ['#/play/setlist/friday/x%2F1', '1', 'Zebra', 'Band', 'Em'],
    ['#/play/setlist/friday/a', '2', 'Alpha', 'Unknown artist', ''],
    ['#/play/setlist/friday/m', '3', 'Middle', 'Unknown artist', 'C'],
  ]);
  assert.match(markup, /<ol class="song-list">/);
});

// Rule (Content): a setlist without songs shows the empty state instead of the list.
test('an empty setlist shows the empty state', () => {
  const markup = String(setlistView({ setlist: setlist('Empty'), songs: [] }));
  assert.match(markup, /setlist-header__count">0 songs</);
  assert.match(markup, /<a class="empty-state empty-state--action" href="#\/setlist\/[^"]+\/add" tabindex="-1">No songs yet. Tap Add songs to choose some.<\/a>/);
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

// Rule (Setlist: Add songs and Edit; Start): below the heading, an accent Play link
// first (the triangle; to play mode at the first song), then plain Add songs (with the
// plus) and Edit links to the song picker and the Edit setlist screen, ids encoded.
test('the Play, Add songs and Edit links start play mode, open the song picker and the Edit setlist screen', () => {
  const markup = String(setlistView({ setlist: { ...setlist('Gig'), id: 'a/b' }, songs: [song('x/1', 'One'), song('b', 'Two')] }));
  assert.match(markup, /<\/header>\s*<div class="setlist-actions">\s*<a class="pill-button pill-button--accent" href="#\/play\/setlist\/a%2Fb\/x%2F1"><svg [^>]*aria-hidden="true">[\s\S]*?<\/svg>Play<\/a>\s*<a class="pill-button pill-button--plain" href="#\/setlist\/a%2Fb\/add"><svg [^>]*aria-hidden="true">[\s\S]*?<\/svg>Add songs<\/a>\s*<a class="pill-button pill-button--plain" href="#\/setlist\/a%2Fb\/edit">Edit<\/a>/);
});

// Rule (Start): an empty setlist has no Play pill; Add songs and Edit stay.
test('an empty setlist has no Play link', () => {
  const markup = String(setlistView({ setlist: { ...setlist('Gig'), id: 'a/b' }, songs: [] }));
  assert.doesNotMatch(markup, /Play|\/play\//);
  assert.match(markup, /pill-button--plain" href="#\/setlist\/a%2Fb\/add"/);
  assert.match(markup, /pill-button--plain" href="#\/setlist\/a%2Fb\/edit">Edit</);
});

// Rules (import-export.md, The More menu): the More button at the right of the name
// and the count, in the header; its menu holds only Export setlist.
test('the More button is at the right of the heading and its menu exports the setlist', () => {
  const markup = String(setlistView({ setlist: setlist('Gig'), songs: [] }));
  assert.match(markup, /<header class="setlist-header">\s*<div class="setlist-header__text">[^]*?<\/p>\s*<\/div>\s*<button class="more-button"[^>]*aria-controls="more-menu"[^]*?<\/button>\s*<\/header>/);
  assert.deepEqual([...markup.matchAll(/role="menuitem" value="([^"]*)"/g)].map((m) => m[1]), ['export-setlist']);
});

// Rules (Continue, play-mode.md): given a song to continue with, the first pill reads
// Continue and leads to play mode at that song, and only that song's row is marked;
// otherwise it reads Play and leads to the first song and no row is marked.
test('Continue leads to the remembered song and marks its row', () => {
  const songs = [song('a', 'Alpha'), song('b', 'Beta'), song('c', 'Gamma')];
  const state = { setlist: setlist('Gig', ['a', 'b', 'c']), songs };
  const play = String(setlistView(state));
  assert.match(play, /<a class="pill-button pill-button--accent" href="#\/play\/setlist\/friday\/a">[\s\S]*?<\/svg>Play<\/a>/);
  assert.doesNotMatch(play, /song-row--continue|aria-current/);

  const markup = String(setlistView({ ...state, continueId: 'b' }));
  assert.match(markup, /<a class="pill-button pill-button--accent" href="#\/play\/setlist\/friday\/b">[\s\S]*?<\/svg>Continue<\/a>/);
  const marked = [...markup.matchAll(/<a class="song-row song-row--continue" href="([^"]*)" aria-current="true">/g)];
  assert.deepEqual(marked.map((m) => m[1]), ['#/play/setlist/friday/b']);
  assert.equal([...markup.matchAll(/class="song-row[ "]/g)].length, 3);
});
