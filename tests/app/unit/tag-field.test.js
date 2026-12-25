// Tags field of the song form (product spec songs.md, "Song tags" — Tags in the song
// form; components/tag-field.js): the label and the input with Add, a chip per tag with
// its remove button, the suggestions, the message tied to the input, and every tag
// shown as text. Adding and removing at work is in e2e/song-tags.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagField } from '../../../app/src/ui/components/tag-field.js';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { ATTACK_FIELDS } from '../attack-strings.js';

const field = (state = {}) => String(tagField({ tags: [], text: '', error: null, suggestions: [], ...state }));

// Rule (Tags in the song form): the label Tags, the input "Add a tag" (not corrected)
// with the Add button; no chips and no suggestions when there are none.
test('an empty field shows the input and Add only', () => {
  const markup = field();
  assert.match(markup, /<label class="field-label" for="song-tags">Tags<\/label>/);
  assert.match(markup, /<input class="text-field tag-field__input" id="song-tags" type="text" autocomplete="off" autocapitalize="off"\s+autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Add a tag" value=""\s+aria-invalid="false" aria-describedby="">/);
  assert.match(markup, /<button class="pill-button pill-button--accent-outline tag-field__add" type="button" data-action="tag-add">Add<\/button>/);
  assert.match(markup, /<ul class="tag-field__chips" id="song-tags-chips" aria-label="Tags of this song" hidden>/);
  assert.match(markup, /id="song-tags-suggestions" role="group" aria-label="Suggested tags" hidden>/);
  assert.doesNotMatch(markup, /field-message|maxlength/);
});

// Rules (Tags in the song form): a chip per tag with × named "Remove tag <tag>"; a
// suggestion per tag; the typed text stays; the message is tied to the input.
test('chips, suggestions, the typed text and the message', () => {
  const markup = field({ tags: ['folk', 'Slovak'], text: 'xyz', error: { code: 'too-many-tags', max: 10 }, suggestions: ['English'] });
  const chips = [...markup.matchAll(/<li class="tag-field__chip"><span class="tag-field__name">([^<]*)<\/span><button[^>]*data-action="tag-remove" data-item="([^"]*)" aria-label="([^"]*)"/g)]
    .map(([, name, item, label]) => [name, item, label]);
  assert.deepEqual(chips, [['folk', 'folk', 'Remove tag folk'], ['Slovak', 'Slovak', 'Remove tag Slovak']]);
  assert.match(markup, /data-action="tag-suggest" data-item="English" aria-label="Add tag English"><span class="tag-field__plus" aria-hidden="true">\+<\/span><span class="tag-field__name">English<\/span>/);
  assert.match(markup, /value="xyz"\s+aria-invalid="true" aria-describedby="song-tags-message">/);
  assert.match(markup, /<p class="field-message" id="song-tags-message">At most 10 tags\.<\/p>/);
  assert.doesNotMatch(markup, / hidden>/);
});

// Rule (Security): a tag, a suggestion and the typed text are shown as text.
test('every tag is shown as text', () => {
  for (const value of Object.values(ATTACK_FIELDS)) {
    const markup = field({ tags: [value], text: value, suggestions: [value] });
    assert.ok(markup.includes(`<span class="tag-field__name">${escapeHtml(value)}</span>`), value);
    assert.ok(markup.includes(`value="${escapeHtml(value)}"`), value);
    assert.ok(markup.includes(`aria-label="Remove tag ${escapeHtml(value)}"`), value);
    assert.doesNotMatch(markup, /<(script|img|svg|iframe)/i);
  }
});
