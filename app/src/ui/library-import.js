// Saving checked songs and setlists into the library (product spec import-export.md,
// "Conflicts", "Result", "Saving fails"), the last steps shared by Import file
// (ui/import-flow.js) and Save to my library of the guest setlist (live-room.md, T-226):
//
// 1. The import is planned against the stored data (previewImport). Given conflicts,
//    the conflict question shows: Keep both, Replace mine, Skip or Cancel. Cancel
//    (also Escape, a tap outside, Back, the screen hidden) saves nothing.
// 2. The import is saved in one transaction with the choice, matched again against
//    the stored data (saveImport): changes made in another tab meanwhile get the same
//    choice, without a new question. Without conflicts it is saved with Skip, so
//    a conflict that appears only in that moment leaves the user's version as it is.
// 3. The result shows, or that saving failed (then nothing was changed).
//
// The caller says where the dialogs show (`ask`) and in which words
// (components/import-message.js).

import { STORAGE_FAILURES } from '../data/database.js';
import { previewImport, saveImport } from '../data/library-repository.js';
import { messageDialog } from './components/dialog.js';
import { conflictQuestion, importResultMessage } from './components/import-message.js';
import { html } from './html.js';
import { t } from './texts.js';

/** The buttons of the conflict question, stacked: the recommended first, the safe one last. */
const conflictButtons = () => [
  { label: t('common.keepBoth'), value: 'keep-both', variant: /** @type {const} */ ('accent') },
  { label: t('import.conflicts.replace'), value: 'replace' },
  { label: t('import.conflicts.skip'), value: 'skip' },
  { label: t('common.cancel'), value: 'cancel' },
];

/** @typedef {Omit<Parameters<typeof import('./components/dialog.js').dialog>[0], 'id'>} Question */

/**
 * @param {import('../domain/library-file.js').LibraryFile} file checked songs and setlists
 * @param {object} shown
 * @param {import('./components/import-message.js').ImportWords} shown.words
 * @param {(question: Question) => Promise<string | null>} shown.ask shows a dialog and
 *   resolves with the chosen button's value, or null when the screen is gone
 * @returns {Promise<boolean>} whether anything was written to the library
 */
export async function saveToLibrary(file, { words, ask }) {
  const show = ({ title, lines }) => ask(messageDialog(title, lines));
  let plan;
  try {
    plan = await previewImport(file);
    /** @type {import('../domain/import-plan.js').ImportChoice} */
    let choice = 'skip';
    if (plan.conflicts.length > 0) {
      const answer = await ask(conflictDialog(plan, words));
      if (answer !== 'keep-both' && answer !== 'replace' && answer !== 'skip') return false; // Cancel
      choice = answer;
    }
    plan = await saveImport(file, choice);
  } catch (failure) {
    if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
    await show({ title: words.title, lines: [words.saveFailure] });
    return false;
  }
  await show(importResultMessage(plan.result, words));
  return plan.writes.songs.length + plan.writes.setlists.length > 0;
}

/**
 * The conflict question. Every name in it is shown as plain text.
 * @param {import('../domain/import-plan.js').ImportPlan} plan
 * @param {import('./components/import-message.js').ImportWords} words
 * @returns {Question}
 */
function conflictDialog(plan, words) {
  const { title, summary, label, lines, more } = conflictQuestion(plan, words);
  const content = html`<p>${summary}</p>
<p class="conflict-list__label">${label}</p>
<ul class="conflict-list">${lines.map((line) => html`<li>${line}</li>`)}${more && html`<li>${more}</li>`}</ul>`;
  return { title, content, buttons: conflictButtons(), stacked: true };
}
