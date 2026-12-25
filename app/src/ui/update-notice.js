// The app was updated in another tab (product spec songs.md, "Manage songs (M5)"):
// a newer app version changed the stored data, so this tab has let go of the
// storage (data/database.js, onOutdated). The notice bar (design guidelines,
// "Components (M5)", Notice bar) says so at the top of the window, above every
// screen, with one button that reloads the tab. The page moves down by the bar's
// height (--notice-height, base.css), so the bar covers no button of the screen
// (M101). It takes the place of the error message (main.js). The screen below stays as it is, so
// an open form keeps its text on screen to be copied; a Save there fails with the
// form's own message.

import { delegate } from './events.js';
import { html, render } from './html.js';
import { log } from './log.js';
import { t } from './texts.js';

/** Shows the notice bar once; later calls change nothing. */
export function showUpdateNotice() {
  if (document.querySelector('.notice-bar')) return;
  log.info('The app was updated in another tab: storage closed, reload needed');
  const bar = document.createElement('div');
  bar.className = 'notice-bar';
  // An alert, not a status: screen readers announce it at once, and the user has to act.
  bar.setAttribute('role', 'alert');
  render(bar, html`<p class="notice-bar__text">${t('updateNotice.text')}</p>
<button class="pill-button pill-button--accent-outline" type="button" data-action="reload">${t('common.reload')}</button>`);
  delegate(bar, 'click', { reload: () => location.reload() });
  document.body.append(bar);
  // Follows the bar's height (its text wraps on a narrow screen or a turned phone).
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--notice-height', `${bar.offsetHeight}px`);
  }).observe(bar);
}
