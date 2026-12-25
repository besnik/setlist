// Feedback by e-mail (product spec settings.md, "About and feedback", M101): the
// contact address, the page the About screen links to, and the mailto address of the
// contact address — the subject, and a body that starts with an empty line for the
// user's text followed by one line with the app version and the browser (its user
// agent text). The e-mail holds no songs, setlists or other data. Also the e-mail that
// asks for a band access key (live-room.md, *Band access key*). The subjects and the text
// for the user come in from ui/, in the language shown; the line of the version stays in
// English, it is for the author. Pure.

/** The contact address (CEO, 2026-12-13). */
export const FEEDBACK_ADDRESS = 'skippovic@gmail.com';

/** The homepage: the Setlist landing page (M212). */
export const HOMEPAGE_URL = 'https://www.halitestudios.workers.dev/setlist/';

/** The source code (the public repository); linked from the guide, not from the About screen. */
export const SOURCE_CODE_URL = 'https://github.com/besnik/setlist';

/**
 * The mailto address of the contact address, with the e-mail prefilled.
 * @param {string} subject
 * @param {string} body
 * @returns {string}
 */
export const mailto = (subject, body) => `mailto:${FEEDBACK_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/**
 * The mailto address of the feedback.
 * @param {{ subject: string, version: string | null, userAgent: string }} about the app
 *   version (null when not known) and the browser's user agent text ('' when not known)
 * @returns {string}
 */
export function feedbackMailto({ subject, version, userAgent }) {
  return mailto(subject, `\n\nSetlist ${version || 'unknown'} · ${userAgent || 'unknown'}`);
}
