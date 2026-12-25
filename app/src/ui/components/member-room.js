// The room this device is in as a member (live-room.md, *Band tab*, "a room you are in",
// and *Join a room*; look from T-223): its block in the Live room card, its state in words,
// the link that plays its setlist and the question before it is left. Pure: state in, HTML
// out. The names come from other people: html escapes them as every value.

import { connectionLine } from '../wording/room-messages.js';
import { html } from '../html.js';
import { playGuestHash } from '../routes.js';
import { dialog } from './dialog.js';
import { PLAY_ICON } from './play-icon.js';
import { t } from '../texts.js';

/** The actions: leave the room, or take back the request to join. */
export const LEAVE_ROOM_ACTION = 'leave-room';
export const CANCEL_JOIN_ACTION = 'cancel-join';

/** @typedef {import('../../data/room/member-room-connection.js').MemberRoomState} MemberRoomState */
/** @typedef {import('../../domain/guest-setlist.js').GuestSetlist} GuestSetlist */

/** Whether the state is a room the device is in or asks to join. @param {MemberRoomState | null} member */
export const isInRoom = (member) => member !== null && member.status !== 'ended';

/** The connection and the setlist in words. @param {MemberRoomState} member */
export function memberStateText({ status, online, setlist }) {
  if (status === 'asking' || online === null) return connectionLine('connecting');
  if (!online) return connectionLine('offline');
  if (status === 'waiting') return t('memberRoom.waiting');
  if (setlist === 'coming') return t('memberRoom.gettingSetlist');
  return setlist === 'failed' ? t('memberRoom.setlistNotSaved') : t('memberRoom.connected');
}

/** The dot before the state; it pulses while the request waits. @param {MemberRoomState} member */
export const memberDot = ({ status, online }) => html`<span class="online-dot ${status === 'waiting' && 'online-dot--waiting'}" data-online="${String(online === true)}"></span>`;

/**
 * Play, or Continue at the place play mode remembers; in a room, Play at its current song.
 * @param {{ guest: GuestSetlist, continueId: string | null, member?: MemberRoomState | null }} kept
 *   member: the room the setlist is from, when the device is in it
 * @param {string} [className] the look: filled, unless it is given
 */
export function playGuestLink({ guest, continueId, member = null }, className = 'pill-button--accent') {
  const current = member?.online && member.song !== null ? guest.songs[member.song]?.id : undefined;
  return html`<a class="pill-button ${className}" data-action="play-guest" href="${playGuestHash(current ?? continueId ?? guest.songs[0].id)}">${PLAY_ICON}${!current && continueId ? t('common.continue') : t('common.play')}</a>`;
}

/** @param {{ member: MemberRoomState, guest: GuestSetlist | null, continueId: string | null }} room */
export function memberRoomBlock({ member, guest, continueId }) {
  const inside = member.status === 'in';
  return html`<div class="band-room">
        <h3 class="band-room__name">${member.name || t('memberRoom.joining')}</h3>
        <p class="band-room__state">${memberDot(member)}${memberStateText(member)}</p>
        <div class="band-card__buttons">
          ${member.setlist === 'kept' && guest && playGuestLink({ guest, continueId, member })}
          ${!inside
            ? html`<button class="pill-button pill-button--plain-outline" type="button" data-action="${CANCEL_JOIN_ACTION}">${t('common.cancel')}</button>`
            : html`<button class="pill-button pill-button--plain-outline" type="button" data-action="${LEAVE_ROOM_ACTION}" aria-haspopup="dialog">${t('liveRoom.leave')}</button>`}
        </div>
      </div>`;
}

/** The question before the room is left. @param {MemberRoomState} member */
export function leaveRoomQuestion({ name }) {
  return dialog({
    id: 'leave-room-dialog',
    title: t('memberRoom.leave.question', { room: name }),
    content: html`<p>${t('memberRoom.leave.text')}</p>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: t('memberRoom.leave'), value: 'leave', variant: 'danger' },
    ],
  });
}
