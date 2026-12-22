// The room this device is in as a member (live-room.md, *Band tab*, "a room you are in",
// and *Join a room*; look from T-223): its block in the Live room card, its state in words,
// the link that plays its setlist and the question before it is left. Pure: state in, HTML
// out. The names come from other people: html escapes them as every value.

import { html } from '../html.js';
import { playGuestHash } from '../routes.js';
import { dialog } from './dialog.js';
import { PLAY_ICON } from './play-icon.js';

/** The actions: leave the room, or take back the request to join. */
export const LEAVE_ROOM_ACTION = 'leave-room';
export const CANCEL_JOIN_ACTION = 'cancel-join';

/** @typedef {import('../../data/room/member-room-connection.js').MemberRoomState} MemberRoomState */
/** @typedef {import('../../domain/guest-setlist.js').GuestSetlist} GuestSetlist */

/** Whether the state is a room the device is in or asks to join. @param {MemberRoomState | null} member */
export const isInRoom = (member) => member !== null && member.status !== 'ended';

/** The connection and the setlist in words. @param {MemberRoomState} member */
export function memberStateText({ status, online, setlist }) {
  if (status === 'asking' || online === null) return 'Connecting…';
  if (!online) return 'Offline. Connecting again…';
  if (status === 'waiting') return 'Waiting for the leader to let you in…';
  if (setlist === 'coming') return 'Getting the setlist…';
  return setlist === 'failed' ? 'The setlist could not be saved on this device.' : 'Connected';
}

/** The dot before the state; it pulses while the request waits. @param {MemberRoomState} member */
export const memberDot = ({ status, online }) => html`<span class="online-dot ${status === 'waiting' && 'online-dot--waiting'}" data-online="${String(online === true)}"></span>`;

/** Play, or Continue at the place play mode remembers. @param {{ guest: GuestSetlist, continueId: string | null }} kept */
export const playGuestLink = ({ guest, continueId }, className = '') => html`<a class="pill-button pill-button--accent ${className}" data-action="play-guest" href="${playGuestHash(continueId ?? guest.songs[0].id)}">${PLAY_ICON}${continueId ? 'Continue' : 'Play'}</a>`;

/** @param {{ member: MemberRoomState, guest: GuestSetlist | null, continueId: string | null }} room */
export function memberRoomBlock({ member, guest, continueId }) {
  const inside = member.status === 'in';
  return html`<div class="band-room">
        <h3 class="band-room__name">${member.name || 'Joining a room'}</h3>
        <p class="band-room__state">${memberDot(member)}${memberStateText(member)}</p>
        <div class="band-card__buttons">
          ${member.setlist === 'kept' && guest && playGuestLink({ guest, continueId })}
          ${!inside
            ? html`<button class="pill-button pill-button--plain-outline" type="button" data-action="${CANCEL_JOIN_ACTION}">Cancel</button>`
            : html`<button class="pill-button pill-button--plain-outline" type="button" data-action="${LEAVE_ROOM_ACTION}" aria-haspopup="dialog">Leave room</button>`}
        </div>
      </div>`;
}

/**
 * The question before the room is left.
 * @param {MemberRoomState} member
 * @param {{ toJoin?: boolean }} [options] toJoin: asked by Join a room
 */
export function leaveRoomQuestion({ name, status }, { toJoin = false } = {}) {
  return dialog({
    id: 'leave-room-dialog',
    title: name === '' ? 'Leave the room?' : `Leave the room “${name}”?`,
    content: status !== 'in'
      ? html`<p>Your request to join is taken back.</p>`
      : html`<p>The setlist stays on this device${toJoin && ' until another room replaces it'}.</p>`,
    buttons: [
      { label: 'Cancel', value: 'cancel' },
      { label: 'Leave', value: 'leave', variant: 'danger' },
    ],
  });
}
