// Setlist screen (product spec setlists.md, Setlist, and Security in Saved on the
// device; look from T-152): the pure markup — the screen top bar (Back, Edit, More), the
// name as the heading with the song count, the songs in order in a card list with their
// positions, title, artist and key, each a link to play mode, the bar with Add songs and
// Play, the empty state, no tab bar, and every name shown as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { setlistView } from '../../../app/src/ui/views/setlist-view.js';
import { ATTACK_FIELDS } from '../attack-strings.js';

const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };
const setlist = (name, songIds = []) => ({ id: 'friday', name, songIds, ...times });
const song = (id, title, artist = '', key = '') => ({ id, title, artist, key });

// Rules (Open and close, Content): the top bar starts with the back button "Back to
// setlists", then the name as the heading and the count below it; no tab bar.
test('the back button, the heading and the count', () => {
  const songs = [song('a', 'Amazing Grace', 'Traditional', 'G'), song('b', 'Greensleeves')];
  const markup = String(setlistView({ setlist: setlist('Friday gig', ['a', 'b']), songs }));
  assert.match(markup, /^\s*<div class="screen-bar">\s*<button class="back-button" type="button" data-action="back" aria-label="Back to setlists" title="Back to setlists">/);
  assert.match(markup, /<header class="screen-header">\s*<h1>Friday gig<\/h1>\s*<p class="screen-header__count">2 songs<\/p>/);
  assert.match(String(setlistView({ setlist: setlist('One'), songs: [songs[0]] })), /screen-header__count">1 song</);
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
  assert.match(markup, /<ol class="song-list card-list" data-digits="1">/);
});

// UX (T-152): the list names how many digits its longest position has, so the position
// column is as wide as "9", "99" or "100" (a setlist holds at most 500 songs).
test('the list names the digits of its longest position', () => {
  const songsOf = (count) => Array.from({ length: count }, (_, i) => song(`s${i}`, `Song ${i}`));
  const digits = (count) => /<ol class="song-list card-list" data-digits="(\d)">/.exec(String(setlistView({ setlist: setlist('Gig'), songs: songsOf(count) })))[1];
  assert.deepEqual([1, 9, 10, 99, 100, 500].map(digits), ['1', '1', '2', '2', '3', '3']);
});

// Rule (Content): a setlist without songs shows the empty state instead of the list.
test('an empty setlist shows the empty state', () => {
  const markup = String(setlistView({ setlist: setlist('Empty'), songs: [] }));
  assert.match(markup, /screen-header__count">0 songs</);
  assert.match(markup, /<p class="empty-state__title">No songs yet<\/p>\s*<p class="empty-state__text">Choose songs from your songbook, in the order you play them.<\/p>/);
  assert.match(markup, /<div class="empty-state__buttons">\s*<a class="pill-button pill-button--accent" href="#\/setlist\/friday\/add"><svg [^>]*aria-hidden="true">[\s\S]*?<\/svg>Add songs<\/a>/);
  assert.doesNotMatch(markup, /song-list|action-bar/);
});

// Rule (Security): the setlist name and the song fields are shown as plain text.
test('the setlist name and the songs are shown as text', () => {
  for (const attack of Object.values(ATTACK_FIELDS)) {
    const markup = String(setlistView({ setlist: setlist(attack), songs: [song(attack, attack, attack, 'G')] }));
    assert.ok(markup.includes(`<h1>${escapeHtml(attack)}</h1>`), attack);
    const list = /<ol class="song-list card-list" data-digits="1">([\s\S]*?)<\/ol>/.exec(markup)[1];
    assert.doesNotMatch(list, /<(?!\/?(li|div|a|span)\b)/, attack);
    assert.ok(list.includes(`<div class="song-row__title">${escapeHtml(attack)}</div>`), attack);
  }
});

// Rules (Setlist: Add songs and Edit; Start; T-152): Edit is a link in the top bar, after
// the back button; below the list, a fixed bar with the plain outline Add songs (with the
// plus) and the accent Play (the triangle; to play mode at the first song), ids encoded.
test('the Play, Add songs and Edit links start play mode, open the song picker and the Edit setlist screen', () => {
  const markup = String(setlistView({ setlist: { ...setlist('Gig'), id: 'a/b' }, songs: [song('x/1', 'One'), song('b', 'Two')] }));
  assert.match(markup, /<\/button>\s*<span class="screen-bar__space"><\/span>\s*<a class="round-button" href="#\/setlist\/a%2Fb\/edit" aria-label="Edit setlist" title="Edit setlist"><svg/);
  assert.match(markup, /<\/ol>\s*<div class="action-bar setlist-bar">\s*<div class="action-bar__buttons">\s*<a class="pill-button pill-button--plain-outline" href="#\/setlist\/a%2Fb\/add"><svg [^>]*aria-hidden="true">[\s\S]*?<\/svg>Add songs<\/a>\s*<a class="pill-button pill-button--accent setlist-bar__play" href="#\/play\/setlist\/a%2Fb\/x%2F1"><svg [^>]*aria-hidden="true">[\s\S]*?<\/svg>Play<\/a>/);
});

// Rule (Start): an empty setlist has no Play and no bar; Add songs (in the empty state) and Edit stay.
test('an empty setlist has no Play link', () => {
  const markup = String(setlistView({ setlist: { ...setlist('Gig'), id: 'a/b' }, songs: [] }));
  assert.doesNotMatch(markup, /Play|\/play\/|setlist-bar/);
  assert.match(markup, /href="#\/setlist\/a%2Fb\/add"/);
  assert.match(markup, /href="#\/setlist\/a%2Fb\/edit" aria-label="Edit setlist"/);
});

// Rules (import-export.md, The More menu): the More button last in the top bar; its
// menu holds only Export setlist.
test('the More button is at the right of the heading and its menu exports the setlist', () => {
  const markup = String(setlistView({ setlist: setlist('Gig'), songs: [] }));
  assert.match(markup, /<div class="screen-bar">[^]*?<\/a>\s*<button class="more-button"[^>]*aria-controls="more-menu"[^]*?<\/button>\s*<\/div>\s*<header class="screen-header">/);
  assert.deepEqual([...markup.matchAll(/role="menuitem" value="([^"]*)"/g)].map((m) => m[1]), ['export-setlist']);
});

// Rules (Continue, play-mode.md): given a song to continue with, the first pill reads
// Continue and leads to play mode at that song, and only that song's row is marked;
// otherwise it reads Play and leads to the first song and no row is marked.
test('Continue leads to the remembered song and marks its row', () => {
  const songs = [song('a', 'Alpha'), song('b', 'Beta'), song('c', 'Gamma')];
  const state = { setlist: setlist('Gig', ['a', 'b', 'c']), songs };
  const play = String(setlistView(state));
  assert.match(play, /<a class="pill-button pill-button--accent setlist-bar__play" href="#\/play\/setlist\/friday\/a">[\s\S]*?<\/svg>Play<\/a>/);
  assert.doesNotMatch(play, /song-row--continue|aria-current/);

  const markup = String(setlistView({ ...state, continueId: 'b' }));
  assert.match(markup, /<a class="pill-button pill-button--accent setlist-bar__play" href="#\/play\/setlist\/friday\/b">[\s\S]*?<\/svg>Continue<\/a>/);
  const marked = [...markup.matchAll(/<a class="song-row song-row--continue" href="([^"]*)" aria-current="true">/g)];
  assert.deepEqual(marked.map((m) => m[1]), ['#/play/setlist/friday/b']);
  assert.equal([...markup.matchAll(/class="song-row[ "]/g)].length, 3);
});
