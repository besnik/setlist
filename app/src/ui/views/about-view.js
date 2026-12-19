// The About screen (product spec settings.md, "About and feedback"; UX "About screen",
// M101): the back button, the card (the app icon, the name as the heading, one line
// the author line "Made by Slavomir Hudak · Halite Studios" and the version, when known), the guide card (the link to the user guide, M211), Feedback (one line, the address as a mailto
// link with the prefilled e-mail, and Copy address with its two texts in one cell and
// the status below), Links (the homepage, when it exists, and Terms and privacy) and the short text on the
// license and privacy. No tab bar, no More button. A pure view: state in, HTML out.

import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { linkRows } from '../components/link-row.js';

/** The class of Copy address while it reads "Copied". */
export const COPIED_CLASS = 'about-copy--copied';

/** The ids of the parts the screen works with. */
export const ABOUT_IDS = Object.freeze({ address: 'about-address', status: 'about-copy-status' });

const BOOK_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 21.5V5.5M8 8h8"/></svg>`;

/** The texts of the status after Copy address. */
export const COPY_STATUS = Object.freeze({
  copied: 'Copied',
  failed: 'Could not copy. Select the address and copy it.',
});

/**
 * The whole screen.
 * @param {{ version: string | null, mailto: string, address: string, homepage: string }} about
 *   version: the app version, null when not known (not shown); mailto: the address's
 *   link with the prefilled e-mail (domain/feedback-mail.js); address: the contact
 *   address; homepage: the page's URL, '' while it does not exist (not shown)
 */
export function aboutView({ version, mailto, address, homepage }) {
  const pages = [
    ['Homepage', homepage],
  ].filter(([, href]) => href).map(([label, href]) => ({ label, text: 'Needs an internet connection', href }));
  // The terms are a page of the app (M213): the same window, works offline.
  pages.push({ label: 'Terms and privacy', href: 'terms/', sameWindow: true });
  return html`
    ${backButton('Back')}
    <header class="about-card">
      <img class="about-card__icon" src="assets/icons/icon-192.png" alt="" width="72" height="72">
      <h1 class="about-card__name">Setlist</h1>
      <p class="about-card__pitch">Your songs and setlists, ready for the stage.</p>
      <p class="about-card__author">Made by Slavomir Hudak · Halite Studios</p>
      ${version ? html`<p class="about-card__version">Version ${version}</p>` : ''}
    </header>
    <a class="guide-card" href="guide/"><span class="guide-card__icon">${BOOK_ICON}</span><span class="guide-card__text"><span class="guide-card__label">User guide</span><span class="guide-card__note">New here? Learn how to use Setlist.</span></span><span class="guide-card__go" aria-hidden="true">Open ›</span></a>
    <section class="about-section" aria-labelledby="about-feedback-heading">
      <h2 class="about-section__heading" id="about-feedback-heading">Feedback</h2>
      <div class="about-section__card about-contact">
        <p class="about-contact__label">A problem, a question or an idea:</p>
        <p class="about-contact__address"><a href="${mailto}" id="${ABOUT_IDS.address}">${address}</a></p>
        <button class="pill-button pill-button--plain about-copy" type="button" data-action="copy-address"><span class="about-copy__label">Copy address</span><span class="about-copy__copied">Copied</span></button>
        <p class="about-contact__status" id="${ABOUT_IDS.status}" role="status" aria-live="polite"></p>
      </div>
    </section>
    <section class="about-section" aria-labelledby="about-links-heading">
      <h2 class="about-section__heading" id="about-links-heading">Links</h2>
      <div class="about-section__card">${linkRows(pages)}</div>
    </section>
    <p class="about-note">Free and open source under the MIT license. No account and no tracking: your songs stay on this device.</p>
  `;
}
