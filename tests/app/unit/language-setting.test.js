// The Language setting (product spec languages.md, "Choosing the language"): the check of a
// stored choice and the language Automatic means (domain/language.js), the stored choice
// (settings repository) and the section with its dialog (components/language-section.js).
// The start of the app and the change on the screen: e2e/language-setting.spec.js.

import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { automaticLanguage, languageChoice } from '../../../app/src/domain/language.js';
import { hasFlag } from '../../../app/src/ui/components/flag.js';
import { languageDialog, languageRow } from '../../../app/src/ui/components/language-section.js';
import { LANGUAGES } from '../../../app/src/ui/texts/languages.js';

const OFFERED = ['en', 'sk', 'cs'];
const languages = [{ code: 'en', name: 'English' }, { code: 'sk', name: 'Slovenčina' }];

// The repository keeps the choice in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?language=${loads++}`);

beforeEach(() => {
  const items = {};
  globalThis.localStorage = { items, getItem: (key) => items[key] ?? null, setItem: (key, value) => { items[key] = value; } };
});
afterEach(() => {
  delete globalThis.localStorage;
});

// Rule: the first preferred language the app offers; the region does not matter; else English.
test('Automatic takes the first preferred language that is offered', () => {
  for (const [preferred, expected] of [
    [['sk-SK', 'en-US'], 'sk'], [['de-DE', 'cs', 'sk'], 'cs'], [['en-GB', 'sk'], 'en'], [['SK'], 'sk'],
    [['de', 'fr-FR'], 'en'], [['skr'], 'en'], [[], 'en'],
  ]) assert.equal(automaticLanguage(preferred, OFFERED), expected, preferred.join());
  assert.equal(automaticLanguage(['sk-SK'], ['en']), 'en', 'a language not offered');
});

// Rule: a stored value that is not an offered language reads as Automatic.
test('a stored choice that is not offered reads as Automatic', () => {
  assert.equal(languageChoice('sk', OFFERED), 'sk');
  for (const stored of [null, '', 'auto', 'de', 'SK', '"sk"']) assert.equal(languageChoice(stored, OFFERED), 'auto', String(stored));
});

test('the choice is stored on the device and read back after a restart', async () => {
  const first = await freshRepository();
  assert.equal(await first.getLanguageChoice(), null);
  await first.setLanguageChoice('sk');
  assert.equal(globalThis.localStorage.items['setlist.language'], 'sk');
  assert.equal(await (await freshRepository()).getLanguageChoice(), 'sk');
});

// Rule: Automatic names the language it means; every language stands under its own name.
test('the row shows the choice, the dialog all of them with the chosen one marked', () => {
  const setting = { choice: 'auto', automatic: 'sk', languages };
  assert.match(String(languageRow(setting, 'heading')), />Automatic \(Slovenčina\)</);
  assert.match(String(languageRow({ ...setting, choice: 'en' }, 'heading')), />English</);
  const markup = String(languageDialog({ ...setting, choice: 'en' }));
  assert.deepEqual([...markup.matchAll(/settings-choice__label">([^<]+)</g)].map(([, name]) => name), ['Automatic (Slovenčina)', 'English', 'Slovenčina']);
  assert.deepEqual([...markup.matchAll(/value="(\w+)"[^>]*aria-current="true"/g)].map(([, value]) => value), ['en']);
});

test('every language of the app has its flag', () => {
  assert.deepEqual(LANGUAGES.filter(({ code }) => !hasFlag(code)), []);
});
