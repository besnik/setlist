// Failure message (product specs songs.md and setlists.md, Save fails): the alert at
// the top of a screen or question after a change could not be saved. One place for
// its look (class failure-message) and its role="alert", so the screens never drift
// apart; the text of a failed change is `common.saveFailed`. Pure: text in, HTML out.

import { html } from '../html.js';

/**
 * @param {string} text what failed, e.g. t('common.saveFailed')
 * @param {string} className the place's own class, e.g. 'edit-failure'
 */
export function failureMessage(text, className) {
  return html`<p class="failure-message ${className}" role="alert">${text}</p>`;
}
