// The clipboard (product spec songs.md, AI prompt and Paste from clipboard; settings.md,
// About and feedback): navigator.clipboard.writeText and readText, each called inside a
// tap's handler so the browser sees the tap (iPhone shows its Paste bubble for a read).
// Writing is used by Copy to clipboard (ui/ai-prompt.js) and Copy address
// (ui/screens/about-screen.js), reading by Paste from clipboard (ui/clipboard-paste.js).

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

/**
 * The text of the clipboard, or null when the browser does not give it (the API
 * missing, a refused permission, any error). Called in a tap's handler before
 * anything is awaited.
 * @returns {Promise<string | null>}
 */
export async function readClipboard() {
  if (typeof navigator.clipboard?.readText !== 'function') return null;
  try {
    const text = await navigator.clipboard.readText();
    return typeof text === 'string' ? text : null;
  } catch (error) {
    // Expected: the browser refused, or the user dismissed its Paste bubble (iPhone);
    // the status says so. Anything else is logged too, and shown the same way.
    if (error?.name !== 'NotAllowedError') log.warn('Could not read the clipboard', error);
    return null;
  }
}
