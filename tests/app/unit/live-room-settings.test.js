// Live room in Settings and the band access key (product spec live-room.md, *Live room in
// Settings*, *Band access key*; T-220): the text rules of the key and the nickname, what
// the settings repository keeps, and the markup of the section.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { groupKey, maskKey, normalizeKey } from '../../../app/src/domain/band-key.js';
import { readNickname } from '../../../app/src/domain/nickname.js';
import { settingsView } from '../../../app/src/ui/views/settings-view.js';

const KEY = 'K7QF2MZD9XPA';

// The repository keeps the values in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?liveRoom=${loads++}`);
let items;

beforeEach(() => {
  items = {};
  globalThis.localStorage = /** @type {any} */ ({
    getItem: (key) => items[key] ?? null,
    setItem: (key, value) => { items[key] = String(value); },
  });
});
afterEach(() => {
  delete globalThis.localStorage;
});

const view = (settings) => String(settingsView({
  language: { choice: 'auto', automatic: 'en', languages: [{ code: 'en', name: 'English' }] },
  chordNotation: 'as-written', playVideo: false, theme: 'auto', accent: 'orange', guest: null, inRoom: false,
  nickname: '', bandKey: '', sync: { state: 'not-connected', providers: [] }, ...settings,
}));

// Rule: the key is shown in groups while typed; nothing is cut off, so a wrong key stays wrong.
test('a key is grouped while typed and masked when kept', () => {
  assert.equal(groupKey('k7qf2'), 'K7QF-2');
  assert.equal(groupKey('K7QF-'), 'K7QF');
  assert.equal(groupKey(' k7qf 2mzd-9xpa '), 'K7QF-2MZD-9XPA');
  assert.equal(normalizeKey(groupKey('k7qf2mzd9xpab')), null);
  assert.equal(groupKey(''), '');
  assert.equal(maskKey(KEY), 'K7QF-••••-••••');
});

// Rule: 1–24 characters after trimming; anything else is no nickname.
test('a nickname is one trimmed line of at most 24 characters', () => {
  assert.equal(readNickname('  Anna\t'), 'Anna');
  assert.equal(readNickname('a'.repeat(24)), 'a'.repeat(24));
  // The last two show nothing: a soft hyphen with a zero-width joiner, a Hangul filler (T-250).
  for (const text of ['a'.repeat(25), '   ', '', null, '\u00AD\u200D', '\u3164']) assert.equal(readNickname(text), '');
});

// Rules: both are kept across restarts; a stored value that cannot be read is empty.
test('the nickname and the key are kept on the device', async () => {
  const first = await freshRepository();
  assert.deepEqual([await first.getNickname(), await first.getBandKey()], ['', '']);
  await first.setNickname(' Anna ');
  await first.setBandKey(KEY);
  const second = await freshRepository();
  assert.deepEqual([await second.getNickname(), await second.getBandKey()], ['Anna', KEY]);
  await second.setBandKey('');
  assert.doesNotMatch(JSON.stringify(items), /K7QF/);

  items = { 'setlist.nickname': 'a'.repeat(99), 'setlist.bandKey': 'broken' };
  const third = await freshRepository();
  assert.deepEqual([await third.getNickname(), await third.getBandKey()], ['', '']);
});

// Rule: the section is always there, without a key it offers to enter one; the whole key is never in the page, and the nickname is only text.
test('the Live room section shows the nickname and the masked key', () => {
  const withKey = view({ nickname: '"><b>', bandKey: KEY });
  assert.match(withKey, /Sync<\/h2>[\s\S]*Live room<\/h2>[\s\S]*Data<\/h2>/);
  assert.match(withKey, /value="&quot;&gt;&lt;b&gt;"/);
  assert.match(withKey, /K7QF-••••-••••[\s\S]*>Remove<\/button>/);
  assert.doesNotMatch(withKey, /2MZD/);
  assert.match(view({ nickname: 'Anna' }), /Needed only to start a room\. Joining works without it\.[\s\S]*>Enter key<\/button>/);
});

// Rule (settings.md, Reset data): the question names the guest setlist, only when there is one.
test('the reset question names the setlist from a live room', () => {
  assert.doesNotMatch(view({}), /from a live room/);
  const guest = /** @type {any} */ ({ setlist: { name: '<b>Gig' } });
  const markup = view({ guest });
  assert.match(markup, /The setlist “&lt;b&gt;Gig” from a live room will be deleted too\. It is not in the backup\./);
  assert.match(view({ guest, inRoom: true }), /will be deleted too, and this device leaves the room\. It is not/);
});
