// The live room in play mode (product spec live-room.md, *Following in play mode*; look from
// T-224): the pure markup of the Room button, the Follow pill, the line that the room ended
// and the room panel. What they do: tests/app/e2e/join-room.spec.js, leader-room.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followPill, roomButton, roomEndLine, roomPanel } from '../../../app/src/ui/components/play-room.js';

const EVIL = '<img src=x>';
const PEOPLE = [{ nickname: 'Leader', online: true, you: false }, { nickname: 'Anna', online: false, you: true }];
const roomOf = (changes = {}) => /** @type {any} */ ({ name: 'Barn gig', pin: null, leads: false, connection: 'online', ended: null, song: 1, canSwitch: false, people: PEOPLE, waiting: [], locked: false, ...changes });
const LED = { pin: '4821', leads: true, canSwitch: true, people: [{ nickname: 'Leader', online: true, you: true }, { nickname: EVIL, online: true, you: false, id: 'm1', canSwitch: true }] };
const button = (changes, following = true) => String(roomButton(roomOf(changes), following, 'bar'));
const panel = (changes, following = true, refusal = null) => String(roomPanel({ room: roomOf(changes), following, refusal, songs: [{ title: 'One' }, { title: EVIL }, { title: 'Three' }] }));
const CROSSED = /M3 3l18 18/;

test('the Room button says what the device does; a dot online, crossed out offline, the requests as a number', () => {
  assert.match(button(), /aria-label="Room, Following"[\s\S]*room-button__dot/);
  assert.match(button({}, false), /aria-label="Room, On your own"/);
  assert.match(button({ canSwitch: true }), /aria-label="Room, Can switch"/);
  assert.doesNotMatch(button(), CROSSED);
  const offline = button({ connection: 'offline' });
  assert.match(offline, /aria-label="Room, Offline\. Connecting again…"/);
  assert.match(offline, CROSSED);
  assert.doesNotMatch(offline, /online-dot/);
  assert.doesNotMatch(button({ connection: 'connecting' }), /online-dot|M3 3l18 18/);
  const asked = button({ ...LED, waiting: [{ id: 'r1', nickname: 'Zuzka' }, { id: 'r2', nickname: 'Eva' }] });
  assert.match(asked, /aria-label="Room, Leading, 2 people want to join"[\s\S]*__count">2</);
  assert.doesNotMatch(asked, /online-dot/);
});

test('Follow names the song of the room', () => {
  assert.match(String(followPill({ song: 2, total: 11 })), />Follow · 3 \/ 11</);
});

test('the line of the end says why and what follows from it', () => {
  const line = (ended, leads = false) => String(roomEndLine({ ended, leads })).replace(/<[^>]*>/g, '');
  assert.match(line('room-ended'), /^The room ended\. You now switch songs only for yourself\./);
  assert.match(line('removed'), /^The leader removed you from the room\. You now/);
  assert.match(line('room-not-found'), /^You are no longer in the room\. You now/);
  assert.match(line('room-not-found', true), /^The room ended\. You now/);
  assert.match(line('update'), /^Update the app to use live rooms\. You now/);
});

test('the leader\'s panel: the PIN, the requests, the whole setlist to switch and the right of each member', () => {
  const markup = panel({ ...LED, waiting: [{ id: 'r1', nickname: EVIL }] });
  assert.match(markup, /Leading · PIN 4821</);
  assert.match(markup, /&lt;img src=x&gt; wants to join<[\s\S]*data-action="reject-request" data-item="r1"[\s\S]*data-action="let-in-request" data-item="r1"/);
  assert.match(markup, /Switch the song for everyone<[\s\S]*data-item="0" aria-current="false"[\s\S]*data-item="1" aria-current="true"[\s\S]*>now<[\s\S]*data-item="2"/);
  assert.match(markup, /Leader \(you\)<[\s\S]*data-action="change-right" data-item="m1" aria-pressed="true"/);
  assert.doesNotMatch(markup, /<img|Leave room/);
  assert.match(markup, /aria-pressed="false"\s+aria-label="Lock room"[\s\S]*Leader \(you\)<[\s\S]*>End room</);
  assert.match(panel({ ...LED, locked: true }), /PIN 4821 · Locked<[\s\S]*aria-pressed="true"\s+aria-label="Lock room"/);
  assert.match(panel(LED, true, 'room-full'), /The room is full\./);
});

test('a member\'s panel: the setlist only with the right to switch, else the song of the room; Leave room', () => {
  const markup = panel({});
  assert.match(markup, /Following<[\s\S]*Song of the room<[\s\S]*&lt;img src=x&gt;<[\s\S]*Anna \(you\)<[\s\S]*Offline<[\s\S]*>Leave room</);
  assert.doesNotMatch(markup, /switch-room-song|change-right|PIN|<img|lock-room|end-room/);
  assert.match(panel({}, false), /On your own</);
  assert.match(panel({ canSwitch: true }), /Can switch<[\s\S]*switch-room-song/);
  assert.match(panel({ song: null }), /In the room</);
});

test('offline the panel shows who was in and lets nothing be switched', () => {
  const markup = panel({ ...LED, connection: 'offline' });
  assert.match(markup, /Offline\. Connecting again…/);
  assert.doesNotMatch(markup, /switch-room-song|>Online</);
  for (const action of ['change-right', 'lock-room', 'end-room']) assert.match(markup, new RegExp(`data-action="${action}"[^>]*aria-disabled="true"`));
});
