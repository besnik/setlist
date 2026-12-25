// One person in a live room: the nickname, whether they are online and the leader's Can
// switch. The same row on the leader's room screen and in the room panel of play mode
// (live-room.md, *Letting people in*). Pure: state in, HTML out; the names come from other
// people.

import { html } from '../html.js';
import { rightButton } from './right-button.js';
import { t } from '../texts.js';

/**
 * While this device is offline the row shows who was in, as last known, and nothing can be changed.
 * @param {{ nickname: string, online: boolean, you?: boolean, id?: string, canSwitch?: boolean }} person
 *   id: only a member the leader may change; without it the row has no Can switch
 * @param {boolean} connected this device is connected to the room
 * @param {import('../html.js').SafeHtml} [action] one more button at the end of the row
 */
export const personRow = ({ id, nickname, online, you, canSwitch }, connected, action) => html`<li class="member-row">
    <div class="member-row__text">
      <div class="member-row__name">${you ? t('liveRoom.you', { nickname }) : nickname}</div>
      ${connected && html`<div class="member-row__state"><span class="online-dot" data-online="${String(online)}"></span>${online ? t('liveRoom.online') : t('liveRoom.offline')}</div>`}
    </div>
    ${id !== undefined && rightButton({ id, nickname, canSwitch }, connected)}
    ${action}
  </li>`;
