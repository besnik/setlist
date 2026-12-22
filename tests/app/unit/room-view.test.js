// The screens of a room this device leads (product spec live-room.md, *Start a room*,
// *Letting people in*; T-222): the pure markup of Start a room, of the room and of its
// questions. The names come from other people: shown as text, never as HTML.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roomView } from '../../../app/src/ui/views/room-view.js';
import { startRoomView } from '../../../app/src/ui/views/start-room-view.js';
import { endRoomDialog, removeMemberDialog, requestDialog } from '../../../app/src/ui/components/room-dialogs.js';

const EVIL = '<img src=x onerror=alert(1)>';
const NOW = new Date(2026, 11, 22, 18, 4);
const ROOM = { pin: '4821', name: EVIL, endsAt: new Date(2026, 11, 23, 18, 4).toISOString(), leaderToken: 'the-token', setlist: {}, songs: [{ id: 'a' }, { id: 'b' }] };
const ANNA = { id: 'm1', nickname: 'Anna', online: true, canSwitch: true };
const PETO = { id: 'm2', nickname: EVIL, online: false, canSwitch: false };

const view = ({ state = {}, ...live } = {}) => String(roomView(/** @type {any} */ ({
  now: NOW, room: ROOM, continueId: null, refusal: null, canShare: true, copy: null,
  state: { status: 'online', code: null, waiting: [], members: [], song: 1, locked: false, ...state }, ...live,
})));

test('an empty room shows the PIN and Share link as the main thing to do', () => {
  const markup = view();
  assert.match(markup, /Ends tomorrow at 18:04</);
  assert.match(markup, /class="room-pin ">4821</);
  assert.match(markup, /pill-button--accent[^>]*data-action="share-link">[\s\S]*Share link</);
  assert.match(markup, /pill-button--plain-outline[^>]*href="#\/play\/room\/4821\/b"/);
  assert.match(markup, /Nobody yet\. Send the link to your band\./);
  assert.match(view({ canShare: false }), />Copy link</);
  assert.match(view({ copy: 'copied' }), />Copied</);
  assert.match(view({ copy: 'failed' }), /Could not copy\. Tell your band the PIN\./);
  assert.doesNotMatch(markup, /the-token|<img/);
});

test('who waits is counted with Answer; the members have Can switch and Remove', () => {
  const markup = view({ state: { waiting: [{ id: 'r1', nickname: EVIL }], members: [ANNA, PETO] } });
  assert.match(markup, /&lt;img[^<]* wants to join<\/h2>[\s\S]*>Answer</);
  assert.match(markup, /pill-button--plain-outline[^>]*data-action="share-link"[\s\S]*pill-button--accent[^>]*href="#\/play\/room\/4821\/b"/);
  assert.match(markup, /Anna<\/div>[\s\S]*Online<\/div>[\s\S]*data-item="m1" aria-pressed="true"\s+aria-label="Can switch: Anna"[\s\S]*aria-label="Remove Anna"/);
  assert.match(markup, /Offline<\/div>[\s\S]*data-item="m2" aria-pressed="false"/);
  assert.doesNotMatch(markup, /<img/);
  assert.match(view({ state: { waiting: [{ id: 'r1', nickname: 'A' }, { id: 'r2', nickname: 'B' }] } }), />2 people want to join</);
});

test('while not connected it says so and nothing can be changed; an ended room only says so', () => {
  const offline = view({ state: { status: 'offline', members: [ANNA] } });
  assert.match(offline, /Offline\. Connecting again…/);
  assert.equal(offline.match(/aria-disabled="true"/g).length, 4, 'Can switch, Remove, Lock and End room');
  assert.doesNotMatch(offline, />Online</);
  assert.match(view({ refusal: 'room-full' }), /The room is full\./);
  const ended = view({ state: { status: 'ended', code: 'room-ended' } });
  assert.match(ended, /The room ended\./);
  assert.doesNotMatch(ended, /share-link/);
  assert.match(view({ state: { status: 'ended', code: 'update' } }), /Update the app to use live rooms\./);
});

test('a locked room says so in place of Share link, and Play is the main thing to do', () => {
  assert.match(view(), /aria-pressed="false"\s+aria-label="Lock room"[^>]*>[\s\S]*<\/svg>Lock<[\s\S]*>End room</);
  const locked = view({ state: { locked: true } });
  assert.match(locked, /room-pin--locked[\s\S]*Locked\. Nobody else can join\.<[\s\S]*pill-button--accent[^>]*data-action="play-room"/);
  assert.match(locked, /aria-pressed="true"\s+aria-label="Lock room"[^>]*>[\s\S]*<\/svg>Locked<[\s\S]*Unlock the room to let people in\./);
  assert.doesNotMatch(locked, /share-link/);
});

test('the questions name the person; Later and Cancel are the safe choices', () => {
  const request = String(requestDialog({ nickname: EVIL }, 2));
  assert.match(request, /&lt;img[^<]* wants to join</);
  assert.match(request, /2 more waiting/);
  assert.match(request, /type="checkbox"[^>]*>Can switch songs for everyone/);
  assert.match(request, /value="let-in"[\s\S]*value="reject"[\s\S]*value="later"[^>]*data-dialog-safe/);
  assert.doesNotMatch(String(requestDialog({ nickname: 'Anna' }, 0)), /more waiting/);
  assert.match(String(removeMemberDialog({ nickname: 'Anna' })), /Remove “Anna” from the room\?[\s\S]*>Cancel<[\s\S]*>Remove</);
  assert.match(String(endRoomDialog()), /End the room for everybody\?[\s\S]*autofocus>Cancel<[\s\S]*>End room</);
  assert.doesNotMatch(request + String(removeMemberDialog({ nickname: EVIL })), /<img/);
});

test('Start a room lists the setlists with songs, the first one chosen', () => {
  const choices = /** @type {any} */ ([{ setlist: { id: 'a', name: EVIL }, songs: [{}] }, { setlist: { id: 'b', name: 'Gig' }, songs: [{}, {}] }]);
  const markup = String(startRoomView({ memberOf: null, leads: null, choices, name: 'Gig "x"', message: 'You are offline.' }));
  assert.match(markup, /value="Gig &quot;x&quot;" maxlength="40"/);
  assert.match(markup, /value="a"[^>]* checked>[\s\S]*1 song<[\s\S]*value="b"[^>]*data-action="choose-setlist" >[\s\S]*2 songs</);
  assert.match(markup, /class="warn-line">You are offline\.<[\s\S]*>Create room</);
  assert.doesNotMatch(markup, /<img/);
  const none = String(startRoomView({ memberOf: null, leads: null, choices: [], name: '', message: null }));
  assert.match(none, /No setlist with songs/);
  assert.doesNotMatch(none, /create-room"/);
  // A member of a room cannot lead one.
  const member = String(startRoomView({ memberOf: EVIL, leads: null, choices, name: 'Gig', message: null }));
  assert.match(String(startRoomView({ memberOf: '', leads: null, choices, name: '', message: null })), /asking to join a live room/);
  assert.match(member, /This device is in the live room “&lt;img/);
  assert.doesNotMatch(member, /<img|create-room"|<input/);
  // Nor can a device that already leads one; it is led to that room.
  const leader = String(startRoomView({ memberOf: null, leads: { name: EVIL, pin: '4821' }, choices, name: '', message: null }));
  assert.match(leader, /This device leads the live room “&lt;img[\s\S]*href="#\/room\/4821">Open room</);
  assert.doesNotMatch(leader, /<img|create-room"|<input/);
});
