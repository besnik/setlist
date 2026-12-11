// Copying to the clipboard (product spec songs.md, AI prompt; settings.md, About and
// feedback): navigator.clipboard.writeText, called inside a tap's handler so the
// browser sees the tap. Used by Copy to clipboard (ui/ai-prompt.js) and Copy address
// (ui/screens/about-screen.js).

import { log } from './log.js';

/** How long a copy button reads "Copied", in milliseconds. */
export const COPIED_TIME = 2000;

/**
 * Writes the text to the clipboard; false when the browser does not (the API missing,
 * a refused permission, any error). Called in a tap's handler before anything is awaited.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function writeClipboard(text) {
  if (typeof navigator.clipboard?.writeText !== 'function') return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // Expected: the browser refused; the caller says so. Anything else is logged too.
    if (error?.name !== 'NotAllowedError') log.warn('Could not write the clipboard', error);
    return false;
  }
}
