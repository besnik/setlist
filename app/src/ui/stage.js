// What every stage screen does (product spec songs.md, "Song view (M3)", Font size
// and Screen stays on; play-mode.md, Font size and screen lock): A− and A+ of the
// stage top bar (components/stage-bar.js) change the font size of the song text, the
// same for every song and remembered on the device (data/settings-repository.js),
// and while the screen is shown it stays on (wake-lock.js). Closing, Edit and the
// keys stay with each screen: their rules differ.

import { canGrowFontSize, canShrinkFontSize, largerFontSize, smallerFontSize } from '../domain/font-size.js';
import { setFontSize } from '../data/settings-repository.js';
import { delegate } from './events.js';
import { keepScreenOn } from './wake-lock.js';

/**
 * Starts the font size buttons and the screen lock for the stage screen in `root`.
 * @param {HTMLElement} root holds the stage top bar and one song sheet
 * @param {number} fontSize the size the screen was rendered with
 * @returns {{ fontSize: () => number, stop: () => void }}
 *   fontSize: the current size (for rendering another song); stop: undoes everything
 */
export function startStage(root, fontSize) {
  let size = fontSize;
  const resize = (change) => () => {
    size = change(size);
    applyFontSize(root, size);
    setFontSize(size);
  };
  const stops = [
    delegate(root, 'click', {
      'smaller-text': resize(smallerFontSize),
      'larger-text': resize(largerFontSize),
    }),
    keepScreenOn(),
  ];
  return {
    fontSize: () => size,
    stop: () => stops.forEach((stop) => stop()),
  };
}

// Updates the shown view in place instead of rendering it again, so the pressed
// button keeps its keyboard focus and the text its scroll position.
function applyFontSize(root, size) {
  root.querySelector('.song-sheet').style.setProperty('--sheet-size', `${size}px`);
  root.querySelector('[data-action="smaller-text"]').disabled = !canShrinkFontSize(size);
  root.querySelector('[data-action="larger-text"]').disabled = !canGrowFontSize(size);
}
