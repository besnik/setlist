// Feedback by e-mail (product spec settings.md, "About and feedback", M101): the
// contact address, the pages the About screen links to, and the mailto address of
// Send feedback — the subject, and a body that starts with an empty line for the
// user's text followed by one line with the app version and the browser (its user
// agent text). The e-mail holds no songs, setlists or other data. Pure.

/** The contact address. A placeholder until the CEO decides (release blocker, M101). */
export const FEEDBACK_ADDRESS = 'feedback@example.com';

/** The homepage and the documentation; empty until the page exists (the About screen then hides it). */
export const HOMEPAGE_URL = '';
export const DOCUMENTATION_URL = '';

/** The subject of Send feedback. */
export const FEEDBACK_SUBJECT = 'Setlist feedback';

/**
 * The mailto address of Send feedback.
 * @param {{ version: string | null, userAgent: string }} about the app version (null
 *   when not known) and the browser's user agent text ('' when not known)
 * @returns {string}
 */
export function feedbackMailto({ version, userAgent }) {
  const body = `\n\nSetlist ${version || 'unknown'} · ${userAgent || 'unknown'}`;
  return `mailto:${FEEDBACK_ADDRESS}?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}&body=${encodeURIComponent(body)}`;
}
