// The search field above a song list (product spec songs.md, "Search"):
// components/search-field.js — the kept search text goes back into the field as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchField } from '../../../app/src/ui/components/search-field.js';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { ATTACK_FIELDS, ATTACK_ID } from '../attack-strings.js';

// Rule (Security): the search text stays inside the field's value.
test('the search text is shown as text', () => {
  const [before, after] = String(searchField('')).split('value=""');
  for (const attack of [...Object.values(ATTACK_FIELDS), ATTACK_ID]) {
    assert.equal(String(searchField(attack)), `${before}value="${escapeHtml(attack)}"${after}`, attack);
  }
});
