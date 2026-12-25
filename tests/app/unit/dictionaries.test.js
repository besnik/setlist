// The dictionaries of the app (product spec languages.md, "Checks" and "Choosing the
// language"): every language of the list is checked against English, a new one without any
// change here, and a key written twice in its file is found. The check itself (tests/app/dictionary.js) is tried on small made-up
// dictionaries of languages with two, three and four plural forms.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RESERVED_NICKNAMES } from '../../../app/src/domain/nickname.js';
import english from '../../../app/src/ui/texts/en.js';
import { LANGUAGES } from '../../../app/src/ui/texts/languages.js';
import { dictionaryProblems, pluralForms, repeatedKeys } from '../dictionary.js';

for (const language of LANGUAGES) {
  test(`the dictionary ${language.code} is right`, async () => {
    const { default: texts, keptInEnglish = [] } = await language.load();
    const source = readFileSync(new URL(`../../../app/src/ui/texts/${language.code}.js`, import.meta.url), 'utf8');
    assert.deepEqual([...dictionaryProblems(language, texts, keptInEnglish, english), ...repeatedKeys(language.code, source)], []);
  });
}

// Rule: a language is offered only when its translation is complete.
test('an offered language is complete, and each code is there once', () => {
  assert.deepEqual(LANGUAGES.filter(({ offered, complete }) => offered && !complete), []);
  assert.equal(new Set(LANGUAGES.map(({ code }) => code)).size, LANGUAGES.length);
});

// Rule (Reserved nicknames): the room refuses the word for the leader of every offered language.
test('the word for the leader in every offered language is a reserved nickname', async () => {
  for (const { code, load } of LANGUAGES.filter(({ offered }) => offered)) {
    assert.ok(RESERVED_NICKNAMES.includes(String((await load()).default['liveRoom.leader']).toLowerCase()), code);
  }
});

const EN = {
  'x.hello': 'Hello {name}',
  'x.live': 'Live room',
  'x.songs': { one: '{count} song', other: '{count} songs' },
};
const SK = {
  'x.hello': 'Ahoj {name}',
  'x.songs': { one: '{count} pieseň', few: '{count} piesne', other: '{count} piesní' },
};
const KEPT = ['x.live'];
const slovak = (changes = {}, { kept = KEPT, complete = true } = {}) => dictionaryProblems({ code: 'sk', complete }, { ...SK, ...changes }, kept, EN);

test('a language needs its own plural forms: two, three or four', () => {
  assert.deepEqual(pluralForms('de'), ['one', 'other']);
  assert.deepEqual(pluralForms('sk'), ['few', 'one', 'other']);
  assert.deepEqual(pluralForms('sl'), ['few', 'one', 'other', 'two']);
  assert.deepEqual(slovak(), []);
  const inOneText = (code, songs) => dictionaryProblems({ code, complete: false }, { 'x.songs': songs }, [], EN);
  assert.deepEqual(inOneText('de', { one: '{count} Lied', other: '{count} Lieder' }), []);
  assert.deepEqual(inOneText('sl', { one: '{count} pesem', two: '{count} pesmi', few: '{count} pesmi.', other: '{count} pesmi!' }), []);
  assert.match(inOneText('sk', { one: '{count} pieseň', other: '{count} piesní' })[0], /^sk: 'x\.songs' has the plural forms one, other; the language needs few, one, other/);
  assert.match(inOneText('de', { one: '{count} Lied', few: '{count} Lieder', other: '{count} Lieder' })[0], /needs one, other/);
  assert.match(inOneText('sk', '{count} piesní')[0], /plural forms none/);
});

test('a missing key, one left over and one both translated and kept in English are reported', () => {
  assert.match(slovak({}, { kept: [] })[0], /^sk: 'x\.live' is missing/);
  assert.match(slovak({ 'x.live': 'Živá miestnosť' })[0], /'x\.live' is translated and also on the list/);
  assert.match(slovak({ 'x.old': 'Staré' })[0], /'x\.old' is not a key of English/);
  assert.match(slovak({}, { kept: [...KEPT, 'x.gone'] })[0], /'x\.gone' is not a key of English/);
});

test('a key written twice is reported once, a plural form or a text that repeats is not', () => {
  const file = (...lines) => `export const keptInEnglish = ['x.live'];\nexport default {\n${lines.join('\n')}\n};`;
  const songs = "'x.songs': { one: 'x.hello', other: 'x.hello' },";
  assert.deepEqual(repeatedKeys('sk', file("'x.hello': 'Ahoj',", songs, "'x.bye': 'Ahoj',")), []);
  const problems = repeatedKeys('sk', file("'x.hello': 'Ahoj',", songs, "'x.hello': 'Čau',", "'x.hello': 'Nazdar',"));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^sk: 'x\.hello' is there twice/);
});

test('an empty text, the English text, other placeholders and HTML are reported', () => {
  assert.match(slovak({ 'x.hello': '' })[0], /'x\.hello' has an empty text/);
  assert.match(slovak({ 'x.hello': 'Hello {name}' })[0], /is the same as in English/);
  assert.match(slovak({ 'x.hello': 'Ahoj {meno}' })[0], /has the placeholders \[meno\], English has \[name\]/);
  assert.match(slovak({ 'x.hello': '<b>Ahoj</b> {name}' })[0], /holds HTML/);
  assert.match(slovak({ 'x.songs': { ...SK['x.songs'], few: 'piesne' } })[0], /placeholders \[\] in the form few/);
});

// Rule: a language still being written is checked only in the keys it already has.
test('a language not complete may miss keys, but not have wrong ones', () => {
  assert.deepEqual(dictionaryProblems({ code: 'sk', complete: false }, {}, [], EN), []);
  assert.equal(slovak({ 'x.hello': '' }, { kept: [], complete: false }).length, 2); // empty, and without {name}
});
