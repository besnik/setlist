// Can switch: the leader's toggle of a member's right to switch songs, on the leader's room
// screen and in the room panel of play mode (live-room.md, *Letting people in*). Pure.

import { html } from '../html.js';
import { t } from '../texts.js';

export const RIGHT_ACTION = 'change-right';

/**
 * @param {{ id: string, nickname: string, canSwitch?: boolean }} member
 * @param {boolean} connected offline nothing can be changed: aria-disabled, not disabled,
 *   so a short loss never takes the focus from the button
 */
export const rightButton = ({ id, nickname, canSwitch }, connected) => html`<button class="tag-pill tag-pill--small" type="button" data-action="${RIGHT_ACTION}" data-item="${id}" aria-pressed="${String(canSwitch)}"
      aria-label="${t('liveRoom.memberCanSwitchName', { nickname })}" aria-disabled="${String(!connected)}">${t('liveRoom.memberCanSwitch')}</button>`;
