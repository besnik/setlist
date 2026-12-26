// The Settings screen's sections (product spec settings.md, "Settings screen"; views/settings-view.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settingsView } from '../../../app/src/ui/views/settings-view.js';

const markup = String(settingsView({
  language: { choice: 'auto', automatic: 'en', languages: [{ code: 'en', name: 'English' }] }, chordNotation: 'as-written', playVideo: false, theme: 'auto', accent: 'orange',
  nickname: '', bandKey: '', guest: null, inRoom: false, sync: { state: 'not-connected', providers: [] },
}));

// Rules: the order of the sections; an icon before the words of every heading, each its
// own, hidden from a screen reader (T-270).
test('every section heading has its own icon before its words', () => {
  const headings = [...markup.matchAll(/<h2 class="settings-section__heading"[^>]*>(<svg[^>]*aria-hidden="true"><path d="([^"]+)"\/><\/svg>)([^<]+)<\/h2>/g)];
  assert.deepEqual(headings.map(([, , , words]) => words), ['Language', 'Chords', 'Play mode', 'Theme', 'Sync', 'Live room', 'Data']);
  const drawings = headings.map(([, , path]) => path);
  assert.ok(!drawings.includes('undefined'));
  assert.equal(new Set(drawings).size, drawings.length);
});
