// The About screen (product spec settings.md, "About and feedback"; UX "About screen",
// M101): the back button, the card (the app icon, the full name in the two colours of the logo as the heading, one line
// the author line "Made by Slavomir Hudak · Halite Studios" the version, when known, and the links to the profiles on social networks, T-301), the guide card (the link to the user guide, M211), Feedback (one line, the address as a mailto
// link with the prefilled e-mail, and Copy address with its two texts in one cell and
// the status below), Links (the homepage and Terms and privacy) and a personal
// message to musicians (T-299). No tab bar, no More button. A pure view: state in, HTML out.

import { homepageAddress, pageAddress } from '../../domain/page-address.js';
import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { linkRows } from '../components/link-row.js';
import { socialLinks } from '../components/social-links.js';
import { languageShown, t } from '../texts.js';

/** The class of Copy address while it reads "Copied". */
export const COPIED_CLASS = 'about-copy--copied';

/** The ids of the parts the screen works with. */
export const ABOUT_IDS = Object.freeze({ address: 'about-address', status: 'about-copy-status' });

const BOOK_ICON = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 21.5V5.5M8 8h8"/></svg>`;

/** The texts of the status after Copy address. */
export const COPY_STATUS = Object.freeze({
  copied: () => t('common.copied'),
  failed: () => t('about.copyFailed'),
});

/**
 * The whole screen.
 * @param {{ version: string | null, mailto: string, address: string }} about
 *   version: the app version, null when not known (not shown); mailto: the address's
 *   link with the prefilled e-mail (domain/feedback-mail.js); address: the contact
 *   address
 */
export function aboutView({ version, mailto, address }) {
  // Both in the language shown. The terms are a page of the app (M213): the same window, works offline.
  const pages = [
    { label: t('about.homepage'), href: homepageAddress(languageShown()) },
    { label: t('about.terms'), href: pageAddress('terms', languageShown()), sameWindow: true },
  ];
  return html`
    ${backButton(t('common.back'))}
    <header class="about-card">
      <img class="about-card__icon" src="assets/icons/icon-192.png" alt="" width="72" height="72">
      <h1 class="about-card__name"><span class="about-card__play">Play</span> Setlist</h1>
      <p class="about-card__pitch">${t('about.pitch')}</p>
      <p class="about-card__author">${t('about.author')}</p>
      ${version ? html`<p class="about-card__version">${t('common.version', { version })}</p>` : ''}
      ${socialLinks()}
    </header>
    <a class="guide-card" href="${pageAddress('guide', languageShown())}"><span class="guide-card__icon">${BOOK_ICON}</span><span class="guide-card__text"><span class="guide-card__label">${t('about.guide.title')}</span><span class="guide-card__note">${t('about.guide.note')}</span></span><span class="guide-card__go" aria-hidden="true">${t('about.guide.open')} ›</span></a>
    <section class="about-section" aria-labelledby="about-links-heading">
      <h2 class="about-section__heading" id="about-links-heading">${t('about.links')}</h2>
      <div class="about-section__card">${linkRows(pages)}</div>
    </section>
    <section class="about-section" aria-labelledby="about-feedback-heading">
      <h2 class="about-section__heading" id="about-feedback-heading">${t('about.feedback')}</h2>
      <div class="about-section__card about-contact">
        <p class="about-contact__label">${t('about.feedback.label')}</p>
        <p class="about-contact__address"><a href="${mailto}" id="${ABOUT_IDS.address}">${address}</a></p>
        <button class="pill-button pill-button--plain about-copy" type="button" data-action="copy-address"><span class="about-copy__label">${t('about.copy')}</span><span class="about-copy__copied">${t('common.copied')}</span></button>
        <p class="about-contact__status" id="${ABOUT_IDS.status}" role="status" aria-live="polite"></p>
      </div>
    </section>
    <p class="about-note">${t('about.note')}<br>${t('about.wish')}</p>
  `;
}
