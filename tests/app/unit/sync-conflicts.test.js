// The conflict question and steps of a sync (product spec sync.md, "Conflicts"; UX "The
// conflict question and steps"): ui/components/sync-conflicts.js — the summary text,
// the title of a step, the time and details of a version, and what a step shows.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  conflictTitle, lineCount, noteLine, stepContent, summaryContent, summaryText, tagsLine, versionDetails, versionTime,
} from '../../../app/src/ui/components/sync-conflicts.js';

const NOW = new Date(2026, 11, 15, 20, 30);
const at = (...parts) => new Date(...parts).toISOString();
const song = (fields) => ({
  id: 's1', title: 'Hallelujah', artist: 'Leonard Cohen', key: 'A', text: 'one\ntwo\n', format: 'chordpro', notation: 'international',
  createdAt: at(2026, 0, 1), updatedAt: at(2026, 11, 15, 18, 4), ...fields,
});
const setlist = (fields) => ({ id: 'l1', name: 'Friday', songIds: ['a', 'b'], createdAt: at(2026, 0, 1), updatedAt: at(2026, 11, 14, 21, 10), ...fields });
const songConflict = (key, fields = {}) => ({ key: `song:${key}`, kind: 'song', mine: song(fields), cloud: song({ ...fields, key: 'G', transpose: undefined }) });
const setlistConflict = (key) => ({ key: `setlist:${key}`, kind: 'setlist', mine: setlist(), cloud: setlist({ songIds: ['a'] }) });

// Rule (Conflicts): the summary counts songs and setlists, singular and plural.
test('the summary counts songs and setlists', () => {
  const tail = 'changed on this device and in your cloud since the last sync. Decide for each which version to keep.';
  assert.equal(summaryText([songConflict('a'), songConflict('b'), songConflict('c'), setlistConflict('x')]), `3 songs and 1 setlist were ${tail}`);
  assert.equal(summaryText([songConflict('a')]), `1 song was ${tail}`);
  assert.equal(summaryText([setlistConflict('x'), setlistConflict('y')]), `2 setlists were ${tail}`);
  const html = String(summaryContent([songConflict('a')]));
  assert.match(html, />Changed on both sides</);
  assert.match(html, /pill-button--plain-outline" type="button" value="cancel" data-dialog-choice data-dialog-safe autofocus>Cancel<\/button>\s*<button class="pill-button pill-button--accent"[^>]*>Resolve</);
});

// Rule (Conflicts): a song as "<title> — <artist>", a setlist as "<name> (setlist)".
test('the title of a step', () => {
  assert.equal(conflictTitle(songConflict('a')), 'Hallelujah — Leonard Cohen');
  assert.equal(conflictTitle(songConflict('a', { artist: '' })), 'Hallelujah — Unknown artist');
  assert.equal(conflictTitle(setlistConflict('x')), 'Friday (setlist)');
});

// UX (Version details): today, yesterday, an earlier day of this year, another year.
test('the time of a version', () => {
  assert.equal(versionTime(at(2026, 11, 15, 18, 4), NOW), 'today 18:04');
  assert.equal(versionTime(at(2026, 11, 14, 21, 10), NOW), 'yesterday 21:10');
  assert.equal(versionTime(at(2026, 11, 12, 8, 5), NOW), '12 December 08:05');
  assert.equal(versionTime(at(2025, 11, 12, 18, 4), NOW), '12 December 2025 18:04');
  assert.equal(versionTime(at(2025, 11, 31, 23, 0), new Date(2026, 0, 1, 9)), 'yesterday 23:00');
});

// UX (Version details): the number of lines of the text; line breaks at the end do not count.
test('the number of lines', () => {
  assert.equal(lineCount('one\ntwo\n\n'), 2);
  assert.equal(lineCount('one\r\n\r\nthree'), 3);
  assert.equal(lineCount(''), 0);
});

// UX (Version details): the key chip as written, the shift only when transposed, the lines.
test('the details of a version', () => {
  assert.equal(String(versionDetails(song({ transpose: 2 }), 'song', NOW)), 'today 18:04 · <span class="key-chip">A</span> (+2) · 2 lines');
  assert.equal(String(versionDetails(song({ text: 'one' }), 'song', NOW)), 'today 18:04 · <span class="key-chip">A</span> · 1 line');
  assert.equal(String(versionDetails(song({ key: '', transpose: -1 }), 'song', NOW)), 'today 18:04 · (−1) · 2 lines');
  assert.equal(String(versionDetails(song({ key: '' }), 'song', NOW)), 'today 18:04 · 2 lines');
  assert.equal(String(versionDetails(setlist(), 'setlist', NOW)), 'yesterday 21:10 · Friday · 2 songs');
  assert.equal(String(versionDetails(setlist({ songIds: ['a'] }), 'setlist', NOW)), 'yesterday 21:10 · Friday · 1 song');
  assert.equal(String(versionDetails(song({ key: '<b>' }), 'song', NOW)), 'today 18:04 · <span class="key-chip">&lt;b&gt;</span> · 2 lines');
});

// Rule (Conflicts): the counter, the versions, the choices, the checkbox when more
// follow (N counts only those after it), Back not on the first, Cancel the safe choice.
test('a step', () => {
  const conflicts = [songConflict('a'), songConflict('b'), songConflict('c'), setlistConflict('x')];
  const first = String(stepContent(conflicts, 0, NOW));
  assert.match(first, />1 of 4</);
  assert.match(first, /tabindex="-1" autofocus>Hallelujah — Leonard Cohen</);
  assert.match(first, />This device<[\s\S]*>Your cloud</);
  assert.match(first, /pill-button--accent"[^>]*data-choice="keep-both">Keep both<[\s\S]*data-choice="keep-mine">Keep mine<[\s\S]*data-choice="keep-cloud">Keep the cloud&#39;s</);
  assert.match(first, />Do the same for the remaining 3</);
  assert.doesNotMatch(first, />Back</);
  assert.match(first, /value="cancel" data-dialog-choice data-dialog-safe>Cancel</);
  const third = String(stepContent(conflicts, 2, NOW));
  assert.match(third, />Do the same for the remaining 1</);
  assert.match(third, /data-action="sync-conflict-back">Back<\/button>\s*<button[^>]*>Cancel</);
  const last = String(stepContent(conflicts, 3, NOW));
  assert.match(last, />Friday \(setlist\)</);
  assert.doesNotMatch(last, /Do the same/);
});

// Rule (Conflicts, M203): a song's version shows its tags ("Tags: Christmas, folk", or
// "No tags") only when the tags of the two versions differ (as written); a tag is text.
test('the tags line of a step shows only when the tags differ', () => {
  assert.equal(tagsLine(song({ tags: ['Christmas', 'folk'] })), 'Tags: Christmas, folk');
  assert.equal(tagsLine(song()), 'No tags');
  const step = (mine, cloud) => String(stepContent([{ key: 'song:s1', kind: 'song', mine: song(mine), cloud: song(cloud) }], 0, NOW));
  assert.match(step({ tags: ['Christmas', 'folk'] }, {}), /This device<\/p>[\s\S]*>Tags: Christmas, folk<[\s\S]*Your cloud<\/p>[\s\S]*>No tags</);
  assert.match(step({ tags: ['folk'] }, { tags: ['Folk'] }), />Tags: folk<[\s\S]*>Tags: Folk</);
  assert.doesNotMatch(step({ tags: ['folk'] }, { tags: ['folk'], text: 'other' }), /Tags:|No tags/);
  assert.doesNotMatch(step({}, { text: 'other' }), /Tags:|No tags/);
  assert.match(step({ tags: ['<img src=x onerror=alert(1)>'] }, {}), />Tags: &lt;img src=x onerror=alert\(1\)&gt;</);
});

// Rule (Conflicts, T-232): the private note line, by the same rule as the tags.
test('the private note line of a step shows only when the notes differ', () => {
  assert.equal(noteLine(song({ privateNote: 'Capo 3' })), 'Private note: Capo 3');
  const step = (mine, cloud) => String(stepContent([{ key: 'song:s1', kind: 'song', mine: song(mine), cloud: song(cloud) }], 0, NOW));
  assert.match(step({ privateNote: 'Capo 3' }, {}), /This device<\/p>[\s\S]*>Private note: Capo 3<[\s\S]*Your cloud<\/p>[\s\S]*>No private note</);
  assert.doesNotMatch(step({ privateNote: 'Capo 3' }, { privateNote: 'Capo 3', text: 'other' }), /rivate note/);
  assert.doesNotMatch(step({}, { text: 'other' }), /rivate note/);
  assert.match(step({ privateNote: '<b>x</b>' }, {}), />Private note: &lt;b&gt;x&lt;\/b&gt;</);
});
