// The questions of the leader's room screen (live-room.md, *Letting people in*; look from
// T-222): one request to join at a time, Remove a member, and End room (T-225; also in play
// mode, ui/play-room.js). ui/room-questions.js renders and opens them. Pure: state in, HTML out; the nicknames come from other people.

import { html } from '../html.js';
import { dialog } from './dialog.js';
import { t } from '../texts.js';

/** The checkbox of the right to switch and the line of how many more wait. */
export const CAN_SWITCH_ID = 'request-can-switch';
export const MORE_WAITING_ID = 'request-more-waiting';

/** @param {number} more how many others wait */
export const moreWaiting = (more) => (more > 0 ? html`${more} more waiting` : html``);

/**
 * Let in, Reject or Later (the safe choice: the request keeps waiting).
 * @param {{ nickname: string }} request
 * @param {number} more how many others wait
 */
export function requestDialog({ nickname }, more) {
  return dialog({
    id: 'request-dialog',
    title: `${nickname} wants to join`,
    stacked: true,
    content: html`
      <p class="request__more" id="${MORE_WAITING_ID}">${moreWaiting(more)}</p>
      <label class="radio-choice request__right"><input type="checkbox" id="${CAN_SWITCH_ID}">Can switch songs for everyone</label>`,
    buttons: [
      { label: 'Let in', value: 'let-in', variant: 'accent' },
      { label: 'Reject', value: 'reject', variant: 'plain-outline' },
      { label: 'Later', value: 'later' },
    ],
  });
}

/** @param {{ nickname: string }} member */
export function removeMemberDialog({ nickname }) {
  return dialog({
    id: 'remove-member-dialog',
    title: `Remove “${nickname}” from the room?`,
    content: html`<p>They leave the room and keep the setlist on their device. They can ask to join again.</p>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: 'Remove', value: 'remove', variant: 'danger' },
    ],
  });
}

export function endRoomDialog() {
  return dialog({
    id: 'end-room-dialog',
    title: 'End the room for everybody?',
    content: html`<p>Nobody can follow any more. The setlist stays on everyone’s device.</p>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: 'End room', value: 'end', variant: 'danger' },
    ],
  });
}
