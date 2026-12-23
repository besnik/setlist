// The room this device is in as a member (product spec live-room.md, *Join a room*; T-223):
// its record, the words of the form, the markup of the Join screen, and the one connection
// the screens share (data/room/member-room-connection.js) with a fake socket. IndexedDB is
// missing here, as where a browser refuses it, so an arrived setlist cannot be kept; that
// it is kept is in tests/app/e2e/join-room.spec.js.

import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { PIN_LENGTH, nicknameError, pinDigits, pinError, validateMemberRoom } from '../../../app/src/domain/member-room.js';
import { getMemberRoom, saveMemberRoom } from '../../../app/src/data/member-room-repository.js';
import { askToJoin, followMemberRoom, leaveMemberRoom, memberRoomName, switchMemberRoom } from '../../../app/src/data/room/member-room-connection.js';
import { joinForm, joinedPart } from '../../../app/src/ui/views/join-view.js';
import { leaveRoomQuestion } from '../../../app/src/ui/components/member-room.js';
import { followGuestPlayRoom } from '../../../app/src/ui/play-room-link.js';
import { LIMITS } from '../../../worker/src/limits.js';

const HOUR = 3_600_000;
const EVIL = '<img src=x>';
const roomOf = (changes = {}) => ({ pin: '4821', name: 'Friday gig', memberId: 'm1', secret: 'the-secret', joinedAt: new Date().toISOString(), ...changes });

/** The screens still following, stopped after each test. */
const following = [];

let items;
beforeEach(() => {
  items = {};
  globalThis.localStorage = /** @type {any} */ ({
    getItem: (key) => items[key] ?? null,
    setItem: (key, value) => { items[key] = String(value); },
    removeItem: (key) => { delete items[key]; },
  });
});
afterEach(() => {
  following.splice(0).forEach(({ stop }) => stop());
  leaveMemberRoom();
  delete globalThis.localStorage;
});

class FakeSocket extends EventTarget {
  readyState = 1;
  sent = [];
  send(text) { this.sent.push(JSON.parse(text)); }
  close() { this.readyState = 3; }
  open() { this.dispatchEvent(new Event('open')); }
  answer(message) { this.dispatchEvent(Object.assign(new Event('message'), { data: typeof message === 'object' && !(message instanceof ArrayBuffer) ? JSON.stringify(message) : message })); }
  drop(code, reason) { this.readyState = 3; this.dispatchEvent(Object.assign(new Event('close'), { code, reason })); }
}

function fakes() {
  const sockets = [];
  return { sockets, parts: { open: () => { sockets.push(new FakeSocket()); return sockets.at(-1); }, origin: () => 'https://setlist.test', online: () => true, onWake: () => () => {} } };
}
const WAITING = { type: 'waiting', name: 'Friday gig' };
const WELCOME = { type: 'welcome', memberId: 'm1', nickname: 'Anna', name: 'Friday gig', canSwitch: false, song: 0 };

/** Follows and asks to join; `state()` is what the screen knows. */
function ask() {
  let state = null;
  const { sockets, parts } = fakes();
  const followed = followMemberRoom((now) => { state = now; }, parts);
  following.push(followed);
  askToJoin({ pin: '4821', nickname: 'Anna' }, parts);
  sockets[0].open();
  return { sockets, parts, followed, state: () => state };
}

test('a record is a room only with every part of it, and only for the life of a room', () => {
  const now = Date.parse('2026-12-22T18:00:00.000Z');
  const room = roomOf({ joinedAt: '2026-12-22T17:00:00.000Z' });
  assert.deepEqual(validateMemberRoom({ ...room, more: 1 }, now), room);
  for (const change of [{ pin: '0821' }, { pin: 4821 }, { name: '' }, { name: 'x'.repeat(41) }, { memberId: '' }, { secret: 1 }, { joinedAt: 'now' }]) {
    assert.equal(validateMemberRoom({ ...room, ...change }, now), null, JSON.stringify(change));
  }
  assert.equal(validateMemberRoom(null, now), null);
  const life = LIMITS.roomLifetimeHours * HOUR;
  assert.notEqual(validateMemberRoom(room, Date.parse(room.joinedAt) + life - 1), null);
  assert.equal(validateMemberRoom(room, Date.parse(room.joinedAt) + life), null);
});

test('the PIN is its digits as typed or pasted; both fields are needed', () => {
  assert.equal(pinDigits('48 21'), '4821');
  assert.equal(pinDigits('PIN 48215'), '4821');
  assert.equal(pinError('482'), `Enter the ${PIN_LENGTH} digits of the PIN.`);
  assert.equal(pinError('4821'), null);
  assert.equal(nicknameError(''), 'Enter a nickname.');
  assert.equal(nicknameError('Anna'), null);
});

test('the Join screen: the form, the wait, then You are in with Play; names are text', () => {
  const form = String(joinForm({ leads: false, pin: '48', nickname: EVIL }));
  assert.match(form, /inputmode="numeric" value="48"[\s\S]*value="&lt;img src=x&gt;" maxlength="24"[\s\S]*type="submit">Join</);
  const leads = String(joinForm({ leads: true, pin: '', nickname: '' }));
  assert.match(leads, /This device leads a live room/);
  assert.doesNotMatch(leads, /<input|<button/);

  const guest = /** @type {any} */ ({ setlist: { name: EVIL }, songs: [{ id: 'a' }, { id: 'b' }] });
  const part = (member, kept = guest) => String(joinedPart({ guest: kept, continueId: null, member: { status: 'in', online: true, name: EVIL, nickname: EVIL, setlist: 'kept', code: null, song: null, ...member } }));
  const waiting = part({ status: 'waiting', setlist: 'coming' });
  assert.match(waiting, /<h1>&lt;img src=x&gt;<\/h1>[\s\S]*Waiting for the leader to let you in…<[\s\S]*You asked to join as &lt;img src=x&gt;\.[\s\S]*>Cancel</);
  assert.doesNotMatch(waiting, /Play/);
  assert.match(part({}), /You are in<[\s\S]*&lt;img src=x&gt;, 2 songs\. [\s\S]*href="#\/play\/guest\/a">/);
  assert.match(part({ song: 1 }), /href="#\/play\/guest\/b">/, 'the song the room is at');
  assert.match(part({ setlist: 'coming' }), /You are in<[\s\S]*Getting the setlist…/);
  assert.doesNotMatch(part({ setlist: 'coming' }), /#\/play/);
  assert.match(part({ online: false }), /Offline\. Connecting again…[\s\S]*#\/play/);
  assert.doesNotMatch(form + waiting + part({}) + String(leaveRoomQuestion({ name: EVIL, status: 'in' })), /<img/);
});

test('a request waits, is let in and keeps the secret at once', () => {
  const { sockets, state } = ask();
  assert.equal(state().status, 'asking');
  assert.equal(memberRoomName(), '', 'asking counts as in a room');
  assert.equal(sockets[0].sent[0].type, 'join');
  assert.equal(sockets[0].sent[0].nickname, 'Anna');
  sockets[0].answer(WAITING);
  assert.deepEqual({ ...state() }, { status: 'waiting', online: true, name: 'Friday gig', nickname: 'Anna', setlist: 'coming', code: null, song: null, canSwitch: false, leaderOnline: false, members: [] });
  assert.equal(getMemberRoom(), null, 'a request is not kept');
  sockets[0].answer({ ...WELCOME, secret: 'the-secret' });
  assert.equal(state().status, 'in');
  const { joinedAt, ...kept } = getMemberRoom();
  assert.deepEqual(kept, { pin: '4821', name: 'Friday gig', memberId: 'm1', secret: 'the-secret' });
  assert.ok(Date.now() - Date.parse(joinedAt) < HOUR);
  assert.doesNotMatch(JSON.stringify(state()), /the-secret/);
  sockets[0].drop(1006, '');
  assert.equal(state().online, false);
  assert.equal(state().status, 'in');
});

test('a member knows the room\'s song, who is in and its right to switch; a refused switch leaves the room\'s song', () => {
  const refusals = [];
  const { sockets, state } = ask();
  following.push(followMemberRoom((_state, refusal) => { if (refusal) refusals.push(refusal); }));
  sockets[0].answer({ ...WELCOME, secret: 'the-secret', song: 2 });
  sockets[0].answer({ type: 'people', leaderOnline: true, members: [{ nickname: 'Anna', online: true }] });
  assert.deepEqual([state().song, state().canSwitch, state().leaderOnline, state().members.length], [2, false, true, 1]);
  sockets[0].answer({ type: 'song', song: 3 });
  sockets[0].answer({ type: 'right', canSwitch: true });
  assert.deepEqual([state().song, state().canSwitch], [3, true]);
  assert.equal(switchMemberRoom(4), true);
  assert.deepEqual(sockets[0].sent.at(-1), { type: 'switch', song: 4 });
  assert.equal(state().song, 4);
  sockets[0].answer({ type: 'right', canSwitch: false }); // taken while the switch was on its way
  sockets[0].answer({ type: 'error', code: 'not-allowed' });
  assert.deepEqual([state().song, state().canSwitch, refusals], [3, false, ['not-allowed']]);
  sockets[0].drop(1006, '');
  assert.equal(switchMemberRoom(5), false);
  assert.equal(state().song, 3, 'as last known');
});

test('a refusal ends the request; the end stays until a screen has shown it', () => {
  const { sockets, followed, state } = ask();
  sockets[0].answer(WAITING);
  followed.stop(); // the member goes to another screen
  sockets[0].drop(4000, 'rejected');
  assert.equal(state().status, 'waiting', 'a stopped listener hears nothing');
  assert.equal(memberRoomName(), null);
  const later = followMemberRoom(() => {});
  assert.deepEqual([later.state.status, later.state.code], ['ended', 'rejected']);
  later.stop();
  const after = followMemberRoom(() => {});
  assert.equal(after.state, null);
  after.stop();
});

test('the room is forgotten when it ended or the member was removed, not when the app is too old', () => {
  for (const [code, reason, kept] of [[1000, 'room-ended', false], [4000, 'removed', false], [4000, 'room-not-found', false], [4000, 'update', true]]) {
    const { sockets, followed, state } = ask();
    sockets[0].answer({ ...WELCOME, secret: 'the-secret' });
    sockets[0].drop(code, reason);
    assert.deepEqual([state().status, state().code], ['ended', reason]);
    assert.equal(getMemberRoom() !== null, kept, String(reason));
    followed.stop();
    leaveMemberRoom();
  }
});

test('an end of an older room keeps the room another tab joined since', () => {
  const { sockets, state } = ask();
  sockets[0].answer({ ...WELCOME, secret: 'the-secret' });
  saveMemberRoom(roomOf({ pin: '5000', memberId: 'm2', secret: 'other' }));
  sockets[0].drop(1000, 'room-ended');
  assert.equal(state().code, 'room-ended');
  assert.equal(getMemberRoom()?.memberId, 'm2');
});

test('a room past its time is forgotten with its secret when it is read', () => {
  saveMemberRoom(roomOf({ joinedAt: '2020-01-01T10:00:00.000Z' }));
  assert.equal(getMemberRoom(), null);
  assert.doesNotMatch(JSON.stringify(items), /the-secret/);
});

test('after a restart the member comes back and asks for a setlist it has not got', async () => {
  saveMemberRoom(roomOf());
  assert.equal(memberRoomName(), 'Friday gig');
  let state;
  const { sockets, parts } = fakes();
  const followed = followMemberRoom((now) => { state = now; }, parts);
  assert.deepEqual([followed.state.status, followed.state.online, followed.state.name], ['in', null, 'Friday gig']);
  sockets[0].open();
  assert.deepEqual(sockets[0].sent, [{ type: 'rejoin', memberId: 'm1', secret: 'the-secret' }]);
  sockets[0].answer(WELCOME);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(state.online, true);
  assert.deepEqual(sockets[0].sent.at(-1), { type: 'setlist' });
  followed.stop();
});

test('a setlist that cannot be kept is said, and the member stays in the room', async () => {
  const { sockets, state } = ask();
  sockets[0].answer({ ...WELCOME, secret: 'the-secret' });
  sockets[0].answer(new ArrayBuffer(4)); // no gzip
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual([state().status, state().setlist], ['in', 'failed']);
});

test('leaving tells the room, forgets the secret and starts nothing again', () => {
  const { sockets, state, parts } = ask();
  sockets[0].answer({ ...WELCOME, secret: 'the-secret' });
  leaveMemberRoom();
  assert.deepEqual(sockets[0].sent.at(-1), { type: 'leave' });
  assert.equal(sockets[0].readyState, 3);
  assert.equal(state(), null);
  assert.equal(getMemberRoom(), null);
  assert.equal(memberRoomName(), null);
  // A new request leaves the room before.
  askToJoin({ pin: '5000', nickname: 'Anna' }, parts);
  askToJoin({ pin: '6000', nickname: 'Anna' }, parts);
  assert.equal(sockets[1].readyState, 3);
  assert.equal(sockets.length, 3);
});

test('a rejection that comes while an older guest setlist plays is still said afterwards', () => {
  const { sockets, parts } = fakes();
  askToJoin({ pin: '4821', nickname: 'Anna' }, parts);
  const playing = followGuestPlayRoom(() => {}); // play mode of the guest setlist: it shows nothing of the request
  sockets[0].open();
  sockets[0].answer(WAITING);
  sockets[0].drop(4000, 'rejected');
  playing.stop();
  const band = followMemberRoom(() => {});
  following.push(band);
  assert.equal(band.state?.code, 'rejected');
});
