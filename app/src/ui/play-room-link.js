// The live room behind play mode (live-room.md, *Following in play mode*): the leader's
// room and the room this device is in as a member, seen the same way by ui/play-room.js.
// Each function starts to follow the connection the other screens share
// (data/room/led-room-connections.js, data/room/member-room-connection.js).

import { answerRequest, endLedRoom, followLedRoom, sendToLedRoom, switchLedRoom } from '../data/room/led-room-connections.js';
import { followMemberRoom, leaveMemberRoom, switchMemberRoom } from '../data/room/member-room-connection.js';
import { t } from './texts.js';

/**
 * A room as play mode knows it.
 * @typedef {object} PlayRoom
 * @property {string} name
 * @property {string | null} pin only for the leader
 * @property {boolean} leads this device leads it
 * @property {'connecting' | 'online' | 'offline'} connection
 * @property {string | null} ended why it ended for this device, a code of ui/wording/room-messages.js; null while it lives
 * @property {number | null} song its current song, a position in the setlist from 0; null: not known yet
 * @property {boolean} canSwitch this device may switch the song for everybody
 * @property {boolean} locked nobody else can ask to join; only for the leader
 * @property {PlayRoomPerson[]} people the leader first
 * @property {{ id: string, nickname: string }[]} waiting who asks to join; only for the leader
 */

/** @typedef {{ nickname: string, online: boolean, you: boolean, id?: string, canSwitch?: boolean }} PlayRoomPerson id and canSwitch only for the leader */

/**
 * @typedef {object} PlayRoomLink
 * @property {PlayRoom | null} now null: the setlist is not played in a room
 * @property {(song: number) => boolean} switchTo moves the room for everybody; false when not connected
 * @property {(requestId: string, letIn: boolean) => void} answer
 * @property {(memberId: string, canSwitch: boolean) => void} setRight
 * @property {(locked: boolean) => void} lock only for the leader, as `end`
 * @property {() => void} end
 * @property {() => void} leave only for a member
 * @property {() => void} stop
 */

/** @callback FollowPlayRoom @param {(now: PlayRoom | null, refusal?: string) => void} onChange @returns {PlayRoomLink} */

const nothing = () => {};
const leaderIs = (online, you) => ({ nickname: t('liveRoom.leader'), online, you });

/**
 * The room this device leads.
 * @param {import('../domain/led-room.js').LedRoom} room
 * @param {Parameters<FollowPlayRoom>[0]} onChange
 * @returns {PlayRoomLink}
 */
export function followLedPlayRoom(room, onChange) {
  /** @param {import('../data/room/led-room-connections.js').LedRoomState} state @returns {PlayRoom | null} null once the leader ended it */
  const seen = ({ status, code, song, waiting, members, locked }) => (code === 'left' ? null : {
    name: room.name, pin: room.pin, leads: true, canSwitch: true, song, waiting, locked,
    connection: status === 'ended' ? 'offline' : status,
    ended: status === 'ended' ? code : null,
    people: [leaderIs(status === 'online', true), ...members.map((member) => ({ ...member, you: false }))],
  });
  const { state, stop } = followLedRoom(room, (now, refusal) => onChange(seen(now), refusal));
  return {
    now: seen(state),
    switchTo: (song) => switchLedRoom(room, song),
    answer: (requestId, letIn) => { answerRequest(room, letIn ? { type: 'approve', requestId, canSwitch: false } : { type: 'reject', requestId }); },
    setRight: (memberId, canSwitch) => { sendToLedRoom(room, { type: 'can-switch', memberId, canSwitch }); },
    lock: (locked) => { sendToLedRoom(room, { type: 'lock', locked }); },
    end: () => { endLedRoom(room); },
    leave: nothing,
    stop,
  };
}

/**
 * The room this device is in as a member, once its setlist is the guest setlist: before
 * that, the guest setlist is one of an older room.
 * @type {FollowPlayRoom}
 */
export function followGuestPlayRoom(onChange) {
  let inRoom = false;
  /** @param {import('../data/room/member-room-connection.js').MemberRoomState | null} state @returns {PlayRoom | null} */
  const seen = (state) => {
    const ended = state?.status === 'ended';
    if (ended ? !inRoom || state.code === 'left' : state?.status !== 'in' || state.setlist !== 'kept') return null;
    inRoom = true;
    return {
      name: state.name, pin: null, leads: false, canSwitch: state.canSwitch, song: state.song, waiting: [], locked: false,
      connection: state.online === null ? 'connecting' : state.online ? 'online' : 'offline',
      ended: ended ? state.code : null,
      people: [leaderIs(state.leaderOnline, false), ...state.members.map((member) => ({ ...member, you: member.nickname === state.nickname }))],
    };
  };
  const { state, stop } = followMemberRoom((now, refusal) => onChange(seen(now), refusal));
  return { now: seen(state), switchTo: switchMemberRoom, answer: nothing, setRight: nothing, lock: nothing, end: nothing, leave: leaveMemberRoom, stop: () => stop(inRoom) };
}
