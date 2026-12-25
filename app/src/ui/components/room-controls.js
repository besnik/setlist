// The leader's controls of a live room, the same on the room screen and in the room panel of
// play mode (live-room.md, *Lock, end, leave*; look from T-225): the heading of who is in
// with Lock at its end, and End room. While the device is offline they are aria-disabled,
// not disabled, so a short loss never takes the focus from them. Pure: state in, HTML out.

import { html } from '../html.js';
import { t } from '../texts.js';

export const LOCK_ACTION = 'lock-room';
export const END_ROOM_ACTION = 'end-room';

/** A padlock. @param {number} size in px */
export const lockIcon = (size) => html`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11"/></svg>`;

/**
 * The heading of the people with Lock, a toggle.
 * @param {import('../html.js').SafeHtml} heading
 * @param {{ locked: boolean, connected: boolean }} room
 */
export const peopleHead = (heading, { locked, connected }) => html`<div class="room-people-head">${heading}
    <button class="tag-pill room-lock" type="button" data-action="${LOCK_ACTION}" aria-pressed="${String(locked)}"
      aria-label="${t('liveRoom.lockRoom')}" aria-disabled="${String(!connected)}">${lockIcon(16)}${locked ? t('liveRoom.locked') : t('liveRoom.lock')}</button>
  </div>`;

/** @param {{ connected: boolean }} room */
export const endRoomButton = ({ connected }) => html`<button class="pill-button pill-button--danger-outline room-end-button" type="button" data-action="${END_ROOM_ACTION}" aria-haspopup="dialog" aria-disabled="${String(!connected)}">${t('liveRoom.end')}</button>`;
