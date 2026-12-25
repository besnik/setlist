// The private note at work on a stage screen (product spec songs.md, "Private note",
// T-232; components/song-note.js): a note longer than 5 lines, as it is laid out now, gets
// the button More, which shows the whole note and then folds it (Less). The lines are
// counted again when the note's width changes (the window, the columns, full screen). An
// open note stays open while its song is drawn again (e.g. transposed); another song
// starts folded, and so does this one after a move to another and back.

import { delegate } from './events.js';
import { t } from './texts.js';

const FOLDED = 'song-note__text--folded';

/**
 * @param {HTMLElement} root the stage screen
 * @returns {{ fit: () => void, stop: () => void }} fit: call it after the song was drawn
 */
export function startSongNote(root) {
  /** @type {string | undefined} the id of the song whose note is open */
  let openFor;
  /** @type {Element | null} the note whose width is watched */
  let watched = null;

  const fit = () => {
    const note = /** @type {HTMLElement | null} */ (root.querySelector('.song-note'));
    if (note !== watched) {
      observer.disconnect();
      if (note) observer.observe(note);
      watched = note;
    }
    if (note?.dataset.item !== openFor) openFor = undefined;
    if (!note) return;
    const text = /** @type {HTMLElement} */ (note.querySelector('.song-note__text'));
    const button = /** @type {HTMLButtonElement} */ (note.querySelector('[data-action="toggle-note"]'));
    text.classList.add(FOLDED); // measured folded
    const long = text.scrollHeight > text.clientHeight + 1;
    const open = long && openFor !== undefined;
    text.classList.toggle(FOLDED, !open);
    button.hidden = !long;
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? t('songNote.less') : t('songNote.more');
  };
  // On the next frame: fit may change the height of the watched note, which the browser
  // reports as an error when it happens inside the observer's own call.
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  });

  const stopClicks = delegate(root, 'click', {
    'toggle-note': () => {
      openFor = openFor === undefined ? /** @type {HTMLElement} */ (watched).dataset.item : undefined;
      fit();
    },
  });
  return {
    fit,
    stop: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      stopClicks();
    },
  };
}
