// The About screen (product spec settings.md, "About and feedback", M101): opened by
// About Setlist in the More menu of the Songs and the Setlists screen. It asks the
// service worker for the app version each time it loads (data/app-version.js) and
// builds the address's mailto link with the version and the browser's user agent
// (domain/feedback-mail.js); it sends and stores nothing. Copy address writes the
// address to the clipboard (ui/clipboard.js): the button reads "Copied" for 2 s and a
// screen reader hears it; when the clipboard refuses, the status shows the failure
// message and the address is selected, to copy by hand.
// The back button and Escape close it where routes.js says (as the Settings screen:
// back to the Songs or the Setlists screen, else the Songs screen in place of this
// address). The browser's Back needs no code.

import { appVersion } from '../../data/app-version.js';
import { DOCUMENTATION_URL, FEEDBACK_ADDRESS, HOMEPAGE_URL, SOURCE_CODE_URL, feedbackMailto } from '../../domain/feedback-mail.js';
import { COPIED_TIME, writeClipboard } from '../clipboard.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { ABOUT_IDS, COPIED_CLASS, COPY_STATUS, aboutView } from '../views/about-view.js';

/** @returns {import('../router.js').Screen} */
export function createAboutScreen() {
  return {
    async load() {
      return { version: await appVersion() };
    },

    show(root, /** @type {{ version: string | null }} */ { version }, navigation) {
      render(root, aboutView({
        version,
        mailto: feedbackMailto({ version, userAgent: navigator.userAgent }),
        address: FEEDBACK_ADDRESS,
        homepage: HOMEPAGE_URL,
        documentation: DOCUMENTATION_URL,
        sourceCode: SOURCE_CODE_URL,
      }));
      window.scrollTo(0, 0);
      /** @type {ReturnType<typeof setTimeout> | undefined} */
      let copiedTimer;

      // Shows the result of a copy: 'copied', 'failed', or '' for none.
      function showCopyResult(result) {
        clearTimeout(copiedTimer);
        const status = root.querySelector(`#${ABOUT_IDS.status}`);
        const button = root.querySelector('[data-action="copy-address"]');
        if (!status || !button) return;
        button.classList.toggle(COPIED_CLASS, result === 'copied');
        status.classList.toggle('about-contact__status--announce', result === 'copied');
        status.textContent = result ? COPY_STATUS[result] : '';
        if (result === 'copied') copiedTimer = setTimeout(() => showCopyResult(''), COPIED_TIME);
      }

      async function copy() {
        if (await writeClipboard(FEEDBACK_ADDRESS)) {
          showCopyResult('copied');
          return;
        }
        showCopyResult('failed');
        const address = root.querySelector(`#${ABOUT_IDS.address}`);
        const selection = window.getSelection();
        if (!address || !selection) return;
        selection.selectAllChildren(address);
      }

      const stops = [
        delegate(root, 'click', { back: navigation.close, 'copy-address': copy }),
        onKeys(document, { Escape: navigation.close }),
      ];
      return () => {
        clearTimeout(copiedTimer);
        stops.forEach((stop) => stop());
      };
    },
  };
}
