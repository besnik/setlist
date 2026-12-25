// The message of an unexpected error (product spec app-shell.md, "Unexpected errors
// (M101)"): a dialog "Something went wrong" with Close and Reload, shown once per start
// of the app when an error nothing caught happens (ui/log.js logUncaughtErrors calls
// showErrorNotice after logging it). Close leaves the screen below as it is, so text in
// an open form can still be copied; Reload reloads the app. The update notice wins
// (ui/update-notice.js): no message while it shows, and main.js closes the message
// when it appears.
//
// The dialog lives in its own holder at the end of <body>, outside the screens' root,
// so a screen's closeDialogs() does not close it; a change of address (Back) closes it
// with Close, as Back closes the screens' dialogs. Keys pressed in it stay in it: the
// screen below (play mode: the arrow keys) does not act on them.

import { dialog } from './components/dialog.js';
import { closeDialogs, openDialog } from './dialogs.js';
import { html, render } from './html.js';
import { t } from './texts.js';

const DIALOG_ID = 'error-notice';
let shown = false;
/** @type {HTMLElement | null} */
let holder = null;

/** Shows the message once per start of the app; later calls change nothing. */
export function showErrorNotice() {
  if (shown || document.querySelector('.notice-bar')) return;
  shown = true;
  holder = document.createElement('div');
  render(holder, dialog({
    id: DIALOG_ID,
    title: 'Something went wrong',
    content: html`<p>Reloading the app usually fixes it. Nothing was deleted. Text you typed stays on screen if you close this.</p>`,
    buttons: [{ label: t('common.close'), value: 'close' }, { label: 'Reload', value: 'reload', variant: 'accent' }],
  }));
  document.body.append(holder);
  const element = /** @type {HTMLDialogElement} */ (holder.querySelector(`#${DIALOG_ID}`));
  element.addEventListener('keydown', (event) => event.stopPropagation());
  const own = holder;
  window.addEventListener('hashchange', closeErrorNotice);
  openDialog(element).then((choice) => {
    window.removeEventListener('hashchange', closeErrorNotice);
    own.remove();
    if (choice === 'reload') location.reload();
  });
}

/** Closes the message if it is open (the update notice takes its place). */
export function closeErrorNotice() {
  if (holder) closeDialogs(holder);
}
