// Feedback by e-mail (product spec settings.md, "About and feedback", M101): the
// contact address, the page the About screen links to, and the mailto address of the
// contact address — the subject, and a body that starts with an empty line for the
// user's text followed by one line with the app version and the browser (its user
// agent text). The e-mail holds no songs, setlists or other data. Also the e-mail that
// asks for a band access key (live-room.md, *Band access key*). Pure.

/** The contact address (CEO, 2026-12-13). */
export const FEEDBACK_ADDRESS = 'skippovic@gmail.com';

/** The homepage: the Setlist landing page (M212). */
export const HOMEPAGE_URL = 'https://www.halitestudios.workers.dev/setlist/';

/** The source code (the public repository); linked from the guide, not from the About screen. */
export const SOURCE_CODE_URL = 'https://github.com/besnik/setlist';

/** The subject of the e-mail. */
export const FEEDBACK_SUBJECT = 'Setlist feedback';

/**
 * The mailto address of the contact address, with the e-mail prefilled.
 * @param {{ version: string | null, userAgent: string }} about the app version (null
 *   when not known) and the browser's user agent text ('' when not known)
 * @returns {string}
 */
export function feedbackMailto({ version, userAgent }) {
  const body = `\n\nSetlist ${version || 'unknown'} · ${userAgent || 'unknown'}`;
  return `mailto:${FEEDBACK_ADDRESS}?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}&body=${encodeURIComponent(body)}`;
}

/** The subject and the body of the request for a band access key: the data the key is given for. */
const ACCESS_SUBJECT = 'Live room — band access key';
const ACCESS_BODY = 'Band name: \nContact person: \nE-mail or phone: \n';

/**
 * The mailto address of the contact address with the request for a band access key.
 * @returns {string}
 */
export function accessMailto() {
  return `mailto:${FEEDBACK_ADDRESS}?subject=${encodeURIComponent(ACCESS_SUBJECT)}&body=${encodeURIComponent(ACCESS_BODY)}`;
}
