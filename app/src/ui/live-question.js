// A question over a part of a screen that is rendered again by itself (live-room.md:
// somebody comes or goes): rendered into an empty place of its own, so it stays open, and
// the focus goes back to the opening control also when that was rendered again meanwhile.

import { openDialog } from './dialogs.js';
import { render } from './html.js';
import { focusKeeper } from './keep-focus.js';

/**
 * @param {HTMLElement} holder the empty place
 * @param {import('./html.js').SafeHtml} template one dialog (components/dialog.js)
 * @param {Element} [opener] the tapped control
 * @returns {Promise<string>} the choice
 */
export async function askLive(holder, template, opener) {
  const back = focusKeeper(opener ?? document.activeElement);
  render(holder, template);
  const choice = await openDialog(/** @type {HTMLDialogElement} */ (holder.querySelector('dialog')), opener);
  if (holder.isConnected) back();
  return choice;
}
