// Sending a short text out (live-room.md, *Start a room*: Share link): the system's share
// sheet where the browser has one, else the clipboard. Called right in a tap's handler,
// as browsers allow both only there.

import { writeClipboard } from './clipboard.js';
import { log } from './log.js';

/** Whether the browser has a share sheet. */
export const canShareText = () => typeof navigator.share === 'function';

/**
 * @param {string} text
 * @returns {Promise<'shared' | 'closed' | 'copied' | 'failed'>} closed: the sheet was
 *   closed without a choice
 */
export async function shareText(text) {
  if (canShareText()) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'closed';
      log.warn(`The share sheet failed (${error?.name}); the text is copied instead.`);
    }
  }
  return (await writeClipboard(text)) ? 'copied' : 'failed';
}
