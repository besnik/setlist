// The conflict questions of a sync (product spec sync.md, "Conflicts"; UX "The conflict
// question and steps"): asks the user about the conflicts a merge returned and resolves
// with a choice for each, or null when the user cancelled. data/sync/sync-run.js applies
// the choices; nothing is saved before this ends.
//
// One dialog (components/sync-conflicts.js) stays open the whole time: the summary
// question first, Resolve replaces it by the first step, and each choice the step by
// the next one (or, after the last, ends the question). Ticked Do the same for the
// remaining N, a choice is applied to this and every remaining conflict and the
// question ends. Back shows the previous step again, with the box unticked; its choice
// is made again. Cancel, Escape, a tap outside, Back of the browser and the Android
// back gesture all cancel (ui/dialogs.js; the screen closes its dialogs when it is
// left, which cancels too).

import { answerDialog, openDialog } from './dialogs.js';
import { delegate } from './events.js';
import { render } from './html.js';
import { CONFLICT_ACTIONS, SYNC_CONFLICTS_ID, stepContent, summaryContent } from './components/sync-conflicts.js';

const DONE = 'done';

/**
 * Asks about the conflicts in the dialog of the Settings screen.
 * @type {import('../data/sync/sync-run.js').AskConflicts}
 */
export async function askSyncConflicts(conflicts) {
  const dialog = /** @type {HTMLDialogElement | null} */ (document.getElementById(SYNC_CONFLICTS_ID));
  if (dialog === null || conflicts.length === 0) return null; // the screen is gone
  const now = new Date();
  /** @type {import('../domain/sync-merge.js').ConflictChoice[]} */
  const choices = [];
  let index = 0;

  const showStep = () => {
    dialog.classList.add('dialog--stacked');
    render(dialog, stepContent(conflicts, index, now));
    // The title takes the focus, so the step opens at its top.
    /** @type {HTMLElement | null} */ (dialog.querySelector('[autofocus]'))?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  };

  const choose = (_event, button) => {
    const choice = /** @type {import('../domain/sync-merge.js').ConflictChoice} */ (button.dataset.choice);
    const sameForRest = /** @type {HTMLInputElement | null} */ (dialog.querySelector(`[data-action="${CONFLICT_ACTIONS.sameForRest}"]`))?.checked ?? false;
    const last = sameForRest ? conflicts.length - 1 : index;
    for (let each = index; each <= last; each += 1) choices[each] = choice;
    if (last === conflicts.length - 1) {
      answerDialog(dialog, DONE);
      return;
    }
    index = last + 1;
    showStep();
  };

  const back = () => {
    if (index === 0) return;
    index -= 1;
    showStep();
  };

  dialog.classList.remove('dialog--stacked');
  render(dialog, summaryContent(conflicts));
  const stop = delegate(dialog, 'click', {
    [CONFLICT_ACTIONS.resolve]: showStep,
    [CONFLICT_ACTIONS.choose]: choose,
    [CONFLICT_ACTIONS.back]: back,
  });
  try {
    const answer = await openDialog(dialog, null);
    if (answer !== DONE) return null;
    return new Map(conflicts.map((conflict, each) => [conflict.key, choices[each]]));
  } finally {
    stop();
  }
}
