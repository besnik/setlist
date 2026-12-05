// The Settings screen (product spec settings.md, "Settings screen"; UX "Settings
// screen"): the back button, the header "Settings" and the settings grouped in
// sections, each with a section heading and a card. In M9 there is one section, Data;
// its content (Reset data…) comes with T-090. No tab bar, no More button, no Save or
// Cancel (a setting is saved as soon as it is changed). A pure view: HTML out.

import { html } from '../html.js';
import { backButton } from '../components/back-button.js';

/** The whole screen. */
export function settingsView() {
  return html`
    ${backButton('Back')}
    <header class="page-header settings-header">
      <div class="page-header__text">
        <h1>Settings</h1>
      </div>
    </header>
    ${section('data', 'Data', html``)}
  `;
}

/**
 * One section: its heading and a card with its content.
 * @param {string} id unique in the page, names the heading
 * @param {string} title the section heading
 * @param {ReturnType<typeof html>} content
 */
function section(id, title, content) {
  const headingId = `settings-${id}-heading`;
  return html`
    <section class="settings-section" aria-labelledby="${headingId}">
      <h2 class="settings-section__heading" id="${headingId}">${title}</h2>
      <div class="settings-section__card" id="settings-${id}">${content}</div>
    </section>
  `;
}
