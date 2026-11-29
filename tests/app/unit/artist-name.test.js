// Artist name (product spec songs.md, "Song list"): one fallback for every place that
// shows the artist.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artistName } from '../../../app/src/ui/components/artist-name.js';

test('the artist is shown as given, "Unknown artist" when empty', () => {
  assert.equal(artistName('Nirvana'), 'Nirvana');
  assert.equal(artistName(''), 'Unknown artist');
});
