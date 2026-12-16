// Export setlists (product spec import-export.md, Export setlists and "Export setlists
// screen"; Security): the pure markup — the heading with the checked count, the
// checkbox rows with the setlist's name and song count, the empty state, Cancel and
// Export (disabled with none checked) in the bottom bar, no search, no tab bar and no
// back button, and every name shown as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../../app/src/ui/html.js';
import { exportSetlistsFailure, exportSetlistsView } from '../../../app/src/ui/views/export-setlists-view.js';
import { ATTACK_FIELDS, ATTACK_ID } from '../attack-strings.js';

const row = (id, name, songCount = 0) => ({ setlist: { id, name, songIds: [] }, songCount });
const view = (state) => String(exportSetlistsView({ rows: [], checked: new Set(), ...state }));

// Rules (Export setlists; UX): the heading, "0 selected", Cancel and a disabled Export
// in the bottom bar; no search field, no tab bar, no back button.
test('the heading, the count and the bottom bar, without a search', () => {
  const markup = view({ rows: [row('a', 'Friday gig', 3)] });
  assert.match(markup, /<h1>Export setlists<\/h1>\s*<p class="export-setlists-header__count" id="export-setlists-count">0 selected<\/p>/);
  assert.match(markup, /data-action="cancel" >Cancel<\/button><button class="pill-button pill-button--accent" type="button" data-action="export" disabled>Export<\/button>/);
  assert.doesNotMatch(markup, /search-field|tab-bar|back-button/);
});

// Rule (Export setlists): with setlists checked the count shows them and Export is enabled.
test('checked setlists are counted and Export is enabled', () => {
  const markup = view({ rows: [row('a', 'A'), row('b', 'B')], checked: new Set(['a', 'b']) });
  assert.match(markup, /id="export-setlists-count">2 selected</);
  assert.match(markup, /data-action="export" >Export</);
});

// Rule (Export setlists): each setlist is a checkbox row with its name and the number
// of its songs, in the given order; checked when it is in the selection.
test('the rows are checkbox rows with the name and the song count', () => {
  const markup = view({ rows: [row('x/1', 'Wedding', 1), row('a', 'Friday gig', 12)], checked: new Set(['a']) });
  const rows = [...markup.matchAll(/<input class="checkbox-row__box" type="checkbox" data-action="toggle" data-item="([^"]*)"\s*(checked)?\s*>\s*<div class="checkbox-row__text">\s*<div class="checkbox-row__name">([^<]*)<\/div>\s*<div class="checkbox-row__count">([^<]*)<\/div>/g)]
    .map(([, id, checked, name, count]) => [id, Boolean(checked), name, count]);
  assert.deepEqual(rows, [['x/1', false, 'Wedding', '1 song'], ['a', true, 'Friday gig', '12 songs']]);
});

// Rule (Export setlists): no setlists, "No setlists yet."; the bottom bar stays.
test('the empty state', () => {
  const markup = view({ rows: [] });
  assert.match(markup, /<p class="empty-state">No setlists yet.<\/p>/);
  assert.match(markup, /data-action="export" disabled>Export</);
});

// Rule (Export setlists): the read failure shows at the top as an alert; none, nothing.
test('the failure message', () => {
  assert.match(String(exportSetlistsFailure('Could not read.')), /<p class="failure-message export-setlists-failure" role="alert">Could not read.<\/p>/);
  assert.equal(String(exportSetlistsFailure(null)), '');
});

// Rule (Security): a setlist's name and id are shown as text, never as markup.
test('names and ids are shown as text', () => {
  for (const attack of Object.values(ATTACK_FIELDS)) {
    const markup = view({ rows: [row(ATTACK_ID, attack)] });
    assert.ok(markup.includes(`<div class="checkbox-row__name">${escapeHtml(attack)}</div>`), attack);
    assert.ok(markup.includes(`data-item="${escapeHtml(ATTACK_ID)}"`), attack);
    const list = /<ul class="export-setlist-list card-list">([\s\S]*)<\/ul>/.exec(markup)[1];
    assert.doesNotMatch(list, /<(?!\/?(li|label|input|div)\b)/, attack);
  }
});
