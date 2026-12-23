// Setlists screen and tab bar (product spec setlists.md, Navigation, Setlists screen,
// Create and Security): the pure markup — the count lines, the rows in the given
// order, the empty state, the name question, the tab bar with the active tab, and
// every setlist name shown as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { setlistsView } from '../../../app/src/ui/views/setlists-view.js';
import { songsView } from '../../../app/src/ui/views/songs-view.js';
import { tabBar, tabOnLeft } from '../../../app/src/ui/components/tab-bar.js';
import { ATTACK_FIELDS } from '../attack-strings.js';

const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };
const row = (name, songCount) => ({ setlist: { id: name, name, songIds: [], ...times }, songCount });

// Rules: the heading shows the number of setlists; each row its name and song count.
test('the heading counts the setlists and each row counts its songs', () => {
  const markup = String(setlistsView({ rows: [row('Friday gig', 12), row('Rehearsal', 1), row('Empty', 0)] }));
  assert.match(markup, /<h1>Setlists<\/h1>\s*<p class="page-header__count">3 setlists<\/p>/);
  const rows = [...markup.matchAll(/setlist-row__name">([^<]*)<\/div>\s*<div class="setlist-row__count">([^<]*)</g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(rows, [['Friday gig', '12 songs'], ['Rehearsal', '1 song'], ['Empty', '0 songs']]);
  assert.match(String(setlistsView({ rows: [row('One', 2)] })), /page-header__count">1 setlist</);
});

// Rule: given there are no setlists, the empty state shows instead of the list.
test('no setlists show the empty state', () => {
  const markup = String(setlistsView({ rows: [] }));
  assert.match(markup, /page-header__count">0 setlists</);
  assert.match(markup, /<p class="empty-state__title">No setlists yet<\/p>\s*<p class="empty-state__text">A setlist holds the songs of one gig, in the order you play them.<\/p>/);
  assert.match(markup, /<div class="empty-state__buttons">\s*<button class="pill-button pill-button--accent" type="button" data-action="new-setlist"\s+aria-haspopup="dialog" aria-controls="new-setlist-dialog">New setlist<\/button>/);
  assert.doesNotMatch(markup, /class="setlist-list"/);
});

// Rule (Create): the Add button "New setlist" opens the name question, Cancel first, Create the submit button.
test('the Add button names the name question, which has the Name field and Cancel and Create', () => {
  const markup = String(setlistsView({ rows: [] }));
  assert.match(markup, /<button class="add-button" type="button" data-action="new-setlist" aria-label="New setlist" title="New setlist"\s+aria-haspopup="dialog" aria-controls="new-setlist-dialog">/);
  assert.match(markup, /<dialog class="dialog" id="new-setlist-dialog" aria-labelledby="new-setlist-dialog-title">/);
  assert.match(markup, /<h2 class="dialog__title" id="new-setlist-dialog-title">New setlist<\/h2>/);
  assert.match(markup, /<label class="field-label" for="new-setlist-dialog-name">Name<\/label>/);
  // Never corrected or capitalized by the keyboard; no maxlength (typing is never cut off).
  const field = /<input [^>]*id="new-setlist-dialog-name"[^>]*>/.exec(markup)[0];
  for (const attribute of ['autocapitalize="off"', 'autocorrect="off"', 'spellcheck="false"', 'autofocus']) assert.ok(field.includes(attribute), attribute);
  assert.doesNotMatch(field, /maxlength/);
  assert.match(markup, /value="cancel" data-dialog-choice >Cancel<\/button><button class="pill-button pill-button--accent" type="button" value="create" data-dialog-choice data-dialog-submit >Create</);
});

// Rule (Security): the setlist name is user input and shows as plain text.
test('setlist names are shown as text', () => {
  for (const attack of Object.values(ATTACK_FIELDS)) {
    const markup = String(setlistsView({ rows: [row(attack, 1)] }));
    const list = /<ul class="setlist-list">([\s\S]*)<\/ul>/.exec(markup)[1];
    assert.doesNotMatch(list, /<(?!\/?(li|div|a)\b)/, attack);
    const played = String(setlistsView({ rows: [{ ...row(attack, 1), playId: attack }] }));
    assert.ok(played.includes(`aria-label="Play ${escapeHtml(attack)}"`), attack);
    const id = escapeHtml(encodeURIComponent(attack));
    assert.ok(played.includes(`href="#/play/setlist/${id}/${id}"`), attack);
    assert.ok(list.includes(`<div class="setlist-row__name">${escapeHtml(attack)}</div>`), attack);
  }
});

// Rule: tapping a row opens the setlist — each row links to the setlist's address.
test('each row links to its setlist', () => {
  const markup = String(setlistsView({ rows: [row('Friday gig', 2), row('a/b c', 0)] }));
  const links = [...markup.matchAll(/<a class="setlist-row__open" href="([^"]*)">/g)].map((m) => m[1]);
  assert.deepEqual(links, ['#/setlist/Friday%20gig', '#/setlist/a%2Fb%20c']);
});

// Rules (Setlists screen, T-152): a setlist with songs has a Play button at the right of
// its card, a link to play mode where the setlist's Play pill leads, named "Play <name>"
// or, for the song to continue with, "Continue <name>"; a setlist without songs has none.
test('a setlist with songs has a Play button', () => {
  const markup = String(setlistsView({ rows: [
    { ...row('Friday gig', 2), playId: 's/1' },
    { ...row('Rehearsal', 3), playId: 'b', continued: true },
    { ...row('Empty', 0), playId: null },
  ] }));
  const plays = [...markup.matchAll(/<a class="setlist-row__play" href="([^"]*)" aria-label="([^"]*)" title="\2"><svg/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(plays, [
    ['#/play/setlist/Friday%20gig/s%2F1', 'Play Friday gig'],
    ['#/play/setlist/Rehearsal/b', 'Continue Rehearsal'],
  ]);
  assert.match(markup, /<li class="setlist-row">\s*<a class="setlist-row__open" href="#\/setlist\/Friday%20gig">[\s\S]*?<\/a>\s*<a class="setlist-row__play"/);
});

// Rule (Setlists screen, T-152): the header sits in the sticky list top bar, the count after the heading.
test('the header is in the list top bar', () => {
  const markup = String(setlistsView({ rows: [] }));
  assert.match(markup, /^\s*<div class="list-bar">\s*<header class="page-header page-header--inline">/);
});

// Rule (keyboard-and-pedal.md, Back between the tabs): to the tab on the left, around.
test('the tab on the left of each tab', () => {
  assert.deepEqual(['setlists', 'songs', 'band'].map(tabOnLeft), ['#/', '#/band', '#/setlists']);
  assert.equal(tabOnLeft('setlist'), null, 'no tab');
});

// Rules (Navigation): the list screens have the tab bar; the shown screen's tab is active.
test('the tab bar links the three screens and marks the active tab', () => {
  const tabs = (markup) => [...markup.matchAll(/<a class="tab-bar__tab" href="([^"]*)" data-action="switch-tab"( aria-current="page")?>/g)].map((m) => [m[1], Boolean(m[2])]);
  assert.deepEqual(tabs(String(tabBar('songs'))), [['#/', true], ['#/setlists', false], ['#/band', false]]);
  assert.deepEqual(tabs(String(tabBar('setlists'))), [['#/', false], ['#/setlists', true], ['#/band', false]]);
  assert.match(String(tabBar('songs')), /<nav class="tab-bar" aria-label="Main">[\s\S]*>Songs<\/span>[\s\S]*>Setlists<\/span>/);
  assert.deepEqual(tabs(String(songsView({ songs: [], shown: [], query: { text: '', tag: '' } }))), [['#/', true], ['#/setlists', false], ['#/band', false]]);
  assert.deepEqual(tabs(String(setlistsView({ rows: [] }))), [['#/', false], ['#/setlists', true], ['#/band', false]]);
});
