// Play bar (product spec play-mode.md, "UX and visual design"; docs/product/design/guidelines.md,
// "Components (M7)", Play bar): the bar at the bottom of play mode. Previous on the
// left, the position and the next song's title in the middle, Next (the accent one) on
// the right. A button with no song in its direction is disabled by `aria-disabled`, not
// `disabled`: it keeps the keyboard focus, so the arrow keys and Escape keep working.
// The screen registers the actions (`previous-song`, `next-song`) and, on a move,
// updates the buttons (playButtonsDisabled) and renders the position block in place
// (playPosition).
//
// Full screen (play-mode.md, Full screen; T-153): the play bar is hidden, and the corners
// (playCorners) show the position and a button that leaves full screen at the top right
// (ui/full-screen.js registers its action), and small Previous and Next buttons with the
// play bar's actions; the screen updates both the same way (PLAY_CORNER_POSITION_ID).

import { html } from '../html.js';
import { LEAVE_FULL_SCREEN_ICON } from './stage-button.js';

/**
 * Where play mode is in its queue.
 * @typedef {object} PlayPlace
 * @property {number} index the current song's place, 0 for the first
 * @property {number} total the songs in the queue
 * @property {string | null} nextTitle the next song's title; null at the last song
 * @property {string} endLabel shown at the last song, e.g. 'End of setlist'
 */

/** @param {PlayPlace} place */
export function playBar(place) {
  const disabled = playButtonsDisabled(place);
  return html`
    <nav class="play-bar" aria-label="Play">
      <div class="play-bar__row">
        <button class="play-button" type="button" data-action="previous-song" aria-label="Previous song"
          title="Previous song" aria-disabled="${String(disabled.previous)}">${PREVIOUS_ICON}</button>
        <div class="play-bar__position" id="${PLAY_POSITION_ID}">${playPosition(place)}</div>
        <button class="play-button play-button--next" type="button" data-action="next-song" aria-label="Next song"
          title="Next song" aria-disabled="${String(disabled.next)}">${NEXT_ICON}</button>
      </div>
    </nav>
  `;
}

/**
 * Which buttons have no song in their direction: Previous at the first song, Next at
 * the last one, both for a queue of one song. The screen sets them again on a move.
 * @param {PlayPlace} place
 * @returns {{ previous: boolean, next: boolean }}
 */
export function playButtonsDisabled({ index, total }) {
  return { previous: index === 0, next: index === total - 1 };
}

/**
 * The corners of full screen: the position and Leave full screen at the top right,
 * Previous and Next at the bottom. Shown only in full screen while the bars are hidden (styles/play-screen.css);
 * hidden from screen readers, which have the play bar.
 * @param {PlayPlace} place
 */
export function playCorners(place) {
  const disabled = playButtonsDisabled(place);
  return html`
    <div class="play-corners" aria-hidden="true">
      <div class="play-corners__top">
        <div class="play-corners__position" id="${PLAY_CORNER_POSITION_ID}">${place.index + 1} / ${place.total}</div>
        <button class="play-corner-exit" type="button" data-action="leave-full-screen" tabindex="-1"
          title="Leave full screen">${LEAVE_FULL_SCREEN_ICON}</button>
      </div>
      <button class="play-corner" type="button" data-action="previous-song" tabindex="-1"
        title="Previous song" aria-disabled="${String(disabled.previous)}">${PREVIOUS_ICON}</button>
      <button class="play-corner play-corner--next" type="button" data-action="next-song" tabindex="-1"
        title="Next song" aria-disabled="${String(disabled.next)}">${NEXT_ICON}</button>
    </div>
  `;
}

/** The id of the position in the corners, which the screen renders again on a move. */
export const PLAY_CORNER_POSITION_ID = 'play-corner-position';

/** The id of the position block, which the screen renders again on a move. */
export const PLAY_POSITION_ID = 'play-position';

/**
 * The position block: `3 / 12`, then "Next: <title>" or the end label.
 * @param {PlayPlace} place
 */
export function playPosition({ index, total, nextTitle, endLabel }) {
  return html`
    <div class="play-bar__count">${index + 1} / ${total}</div>
    <div class="play-bar__next">${nextTitle === null ? endLabel : `Next: ${nextTitle}`}</div>
  `;
}

const PREVIOUS_ICON = html`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;

const NEXT_ICON = html`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
