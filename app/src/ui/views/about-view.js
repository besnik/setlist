// The About screen (product spec settings.md, "About and feedback"; UX "About screen",
// M101): the back button, the card (the app icon, the name as the heading, one line
// and the version, when known), Help and feedback (Send feedback, the address and Copy
// address with its two texts in one cell and the status below), Links (only the pages
// that exist; none: no section) and the short text on the license and privacy. No tab
// bar, no More button. A pure view: state in, HTML out.

import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { linkRows } from '../components/link-row.js';

/** The class of Copy address while it reads "Copied". */
export const COPIED_CLASS = 'about-copy--copied';

/** The ids of the parts the screen works with. */
export const ABOUT_IDS = Object.freeze({ address: 'about-address', status: 'about-copy-status' });

/** The texts of the status after Copy address. */
export const COPY_STATUS = Object.freeze({
  copied: 'Copied',
  failed: 'Could not copy. Select the address and copy it.',
});

/**
 * The whole screen.
 * @param {{ version: string | null, mailto: string, address: string, homepage: string, documentation: string }} about
 *   version: the app version, null when not known (not shown); mailto: Send feedback's
 *   address (domain/feedback-mail.js); address: the contact address; homepage,
 *   documentation: the pages' URLs, '' while a page does not exist (not shown)
 */
export function aboutView({ version, mailto, address, homepage, documentation }) {
  const pages = [
    homepage && { label: 'Homepage', text: 'Needs an internet connection', href: homepage, icon: /** @type {const} */ ('external') },
    documentation && { label: 'Documentation', text: 'Needs an internet connection', href: documentation, icon: /** @type {const} */ ('external') },
  ].filter(Boolean);
  return html`
    ${backButton('Back')}
    <header class="about-card">
      <img class="about-card__icon" src="assets/icons/icon-192.png" alt="" width="72" height="72">
      <h1 class="about-card__name">Setlist</h1>
      <p class="about-card__pitch">Your songs and setlists, ready for the stage.</p>
      ${version ? html`<p class="about-card__version">Version ${version}</p>` : ''}
    </header>
    <section class="about-section" aria-labelledby="about-feedback-heading">
      <h2 class="about-section__heading" id="about-feedback-heading">Help and feedback</h2>
      <div class="about-section__card">
        ${linkRows([{ label: 'Send feedback', text: 'A problem, a question or an idea.', href: mailto, icon: 'mail' }])}
        <div class="about-contact">
          <p class="about-contact__label">Or write to</p>
          <p class="about-contact__address" id="${ABOUT_IDS.address}">${address}</p>
          <button class="pill-button pill-button--plain about-copy" type="button" data-action="copy-address"><span class="about-copy__label">Copy address</span><span class="about-copy__copied">Copied</span></button>
          <p class="about-contact__status" id="${ABOUT_IDS.status}" role="status" aria-live="polite"></p>
        </div>
      </div>
    </section>
    ${pages.length > 0 ? html`
    <section class="about-section" aria-labelledby="about-links-heading">
      <h2 class="about-section__heading" id="about-links-heading">Links</h2>
      <div class="about-section__card">${linkRows(pages)}</div>
    </section>` : ''}
    <p class="about-note">Free and open source under the MIT license. No account and no tracking: your songs stay on this device.</p>
  `;
}
