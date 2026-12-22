// Band screen (product spec live-room.md, Band tab, M300): the pure markup — the Live
// room card with nothing yet, its offline line, and the Band tab, hidden on the other
// screens for now.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandView, offlineLine } from '../../../app/src/ui/views/band-view.js';
import { render } from '../../../app/src/ui/html.js';
import { tabBar } from '../../../app/src/ui/components/tab-bar.js';

const labels = (markup) => [...String(markup).matchAll(/tab-bar__label">([^<]*)</g)].map((m) => m[1]);

// Rule: with nothing yet, the card says what a live room is and offers Join and Start.
test('the Live room card has its line, Join a room and Start a room', () => {
  const markup = String(bandView({ online: true }));
  assert.match(markup, /<h1>Band<\/h1>/);
  assert.match(markup, /<h2 [^>]*>[\s\S]*Live room<\/h2>/);
  assert.match(markup, /Play one setlist together\. When the leader changes the song, everyone follows\./);
  assert.deepEqual([...markup.matchAll(/<button [^>]*>([^<]*)</g)].map((m) => m[1]), ['Join a room', 'Start a room']);
  assert.doesNotMatch(markup, /You are offline/);
});

// Rule: without a network the card says so at once; the buttons stay enabled.
test('offline the card says that joining and starting need the internet', () => {
  const markup = String(bandView({ online: false }));
  assert.match(markup, /role="status"><p [^>]*>You are offline\. Connect to the internet to join or start a room\.<\/p>/);
  assert.doesNotMatch(markup, /disabled/);
  // Back online the line is emptied: a template, as render() refuses a plain ''.
  const place = /** @type {any} */ ({ innerHTML: String(offlineLine(false)) });
  render(place, offlineLine(true));
  assert.equal(place.innerHTML, '');
});

// Rule: the Band tab is hidden until rooms work in the app; the Band screen shows all three.
test('the Band tab shows only on the Band screen for now', () => {
  assert.deepEqual(labels(tabBar('songs')), ['Songs', 'Setlists']);
  assert.deepEqual(labels(tabBar('setlists')), ['Songs', 'Setlists']);
  assert.deepEqual(labels(bandView({ online: true })), ['Songs', 'Setlists', 'Band']);
  assert.match(String(tabBar('band')), /href="#\/band" data-action="switch-tab" aria-current="page"/);
});
