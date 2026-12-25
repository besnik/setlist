// Feedback by e-mail (product spec settings.md, "About and feedback", M101): the
// mailto address of the contact address — the contact address, the subject, and a body
// with an empty line for the user's text and one line with the version and the
// browser ("unknown" for what is not known), all URL-encoded; the pages not shown
// until they exist.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEEDBACK_ADDRESS, HOMEPAGE_URL, SOURCE_CODE_URL, feedbackMailto, mailto } from '../../../app/src/domain/feedback-mail.js';

/** Reads a mailto address back: the address, the subject and the body. */
function readMailto(mailto) {
  const url = new URL(mailto);
  assert.equal(url.protocol, 'mailto:');
  return { address: url.pathname, subject: url.searchParams.get('subject'), body: url.searchParams.get('body') };
}

// Rules: the contact address; the homepage is the Setlist landing page; the source code
// address stays for the guide.
test('the contact address is the real address; the pages are the landing page and the repository', () => {
  assert.equal(FEEDBACK_ADDRESS, 'skippovic@gmail.com');
  assert.equal(HOMEPAGE_URL, 'https://www.halitestudios.workers.dev/setlist/');
  assert.equal(SOURCE_CODE_URL, 'https://github.com/besnik/setlist');
});

// Rule (the address's e-mail): the subject "Setlist feedback"; the body starts with an empty
// line for the user's text, then one line with the app version and the user agent.
test('the e-mail goes to the address with the subject, the version and the browser', () => {
  const mail = readMailto(feedbackMailto({ subject: 'Setlist feedback', version: '2026.12.11', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1' }));
  assert.deepEqual(mail, {
    address: 'skippovic@gmail.com',
    subject: 'Setlist feedback',
    body: '\n\nSetlist 2026.12.11 · Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1',
  });
});

// Rule: what is not known reads "unknown".
test('an unknown version or browser reads unknown', () => {
  assert.equal(readMailto(feedbackMailto({ subject: 'Setlist feedback', version: null, userAgent: '' })).body, '\n\nSetlist unknown · unknown');
});

// The text is URL-encoded, so characters such as & ? # = + and spaces in the user agent
// cannot end the subject or the body early, and spaces are %20 (a "+" would show in some mail apps).
test('every part is URL-encoded', () => {
  const address = feedbackMailto({ subject: 'Setlist feedback', version: '1', userAgent: 'A&b=c?d#e+f g' });
  assert.match(address, /^mailto:skippovic@gmail\.com\?subject=Setlist%20feedback&body=[^&?#+ ]*$/);
  assert.equal(readMailto(address).body, '\n\nSetlist 1 · A&b=c?d#e+f g');
});

// Rule (live-room.md, Band access key; languages.md): the subject and the text come in the
// language shown; accents and the ends of lines arrive as written.
test('a prepared e-mail keeps its subject and its lines', () => {
  assert.deepEqual(readMailto(mailto('Prístupový kľúč', 'Názov kapely: \nE-mail & telefón: \n')), {
    address: FEEDBACK_ADDRESS, subject: 'Prístupový kľúč', body: 'Názov kapely: \nE-mail & telefón: \n',
  });
});
