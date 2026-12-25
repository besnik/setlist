// The texts in the language shown (ui/texts.js; product spec languages.md, "Fallback" and
// "Sentences, numbers and dates"), on real keys of the app and a small made-up translation.

import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { html } from '../../../app/src/ui/html.js';
import { setLanguage, t, tParts } from '../../../app/src/ui/texts.js';

const SK = {
  'common.cancel': 'Zrušiť',
  'common.version': { one: '{count} verzia', few: '{count} verzie', other: '{count} verzií' },
  'about.copy': '{b} a {a}',
};
const LANGUAGES = [
  { code: 'sk', name: 'Slovenčina', load: async () => ({ default: SK }), complete: false, offered: false },
  { code: 'cs', name: 'Čeština', load: async () => { throw new TypeError('Failed to fetch'); }, complete: false, offered: false },
];

afterEach(async () => {
  mock.restoreAll();
  await setLanguage('en');
});

test('a text has its placeholders filled in, in the order of the language', async () => {
  assert.equal(t('common.cancel'), 'Cancel');
  assert.equal(t('common.version', { version: '2026.12.25' }), 'Version 2026.12.25');
  await setLanguage('sk', LANGUAGES);
  // A value is put in as it is, also when it looks like a placeholder.
  assert.equal(t('about.copy', { a: '{b} $&', b: 0 }), '0 a {b} $&');
});

test('a count has the plural form of the language', async () => {
  assert.equal(await setLanguage('sk', LANGUAGES), 'sk');
  assert.deepEqual([0, 1, 2, 4, 5, 22].map((count) => t('common.version', { count })), ['0 verzií', '1 verzia', '2 verzie', '4 verzie', '5 verzií', '22 verzií']);
});

// Security: a user's name in a sentence never becomes markup.
test('a sentence takes pieces of HTML and escapes everything else', async () => {
  await setLanguage('sk', LANGUAGES);
  assert.equal(String(tParts('about.copy', { a: html`<b>tu</b>`, b: '<i>' })), '&lt;i&gt; a <b>tu</b>');
});

// Rule: a missing text is in English, the rest stays in the language.
test('a text missing in the language is in English', async () => {
  await setLanguage('sk', LANGUAGES);
  assert.equal(t('common.cancel'), 'Zrušiť');
  assert.equal(t('common.close'), 'Close');
});

// Rule: a language that cannot be loaded means the whole app in English and a line in the log.
test('a language that cannot be loaded, or is unknown, shows English', async () => {
  const warn = mock.method(console, 'warn', () => {});
  await setLanguage('sk', LANGUAGES);
  assert.equal(await setLanguage('cs', LANGUAGES), 'en');
  assert.equal(t('common.cancel'), 'Cancel');
  assert.equal(await setLanguage('xx', LANGUAGES), 'en');
  assert.equal(warn.mock.callCount(), 2);
});

// Rule: of two quick choices the last one wins, also when its texts come first.
test('of two languages asked for at once the later one is shown', async () => {
  let arrive = () => {};
  const slow = { ...LANGUAGES[0], load: () => new Promise((resolve) => { arrive = () => resolve({ default: SK }); }) };
  const first = setLanguage('sk', [slow]);
  assert.equal(await setLanguage('en'), 'en');
  arrive();
  assert.equal(await first, 'en');
  assert.equal(t('common.cancel'), 'Cancel');
});

// A mistake the project check finds must not stop the app in the middle of a gig.
test('an unknown key shows itself and a missing value its placeholder; both are logged', () => {
  const error = mock.method(console, 'error', () => {});
  assert.equal(t('no.such.key'), 'no.such.key');
  assert.equal(t('common.version'), 'Version {version}');
  assert.equal(error.mock.callCount(), 2);
});
