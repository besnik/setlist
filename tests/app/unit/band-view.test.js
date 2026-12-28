// Band screen (product spec live-room.md, Band tab, M300): the pure markup — the Live
// room card with nothing yet or with the guest setlist, or a room it is in, its lines, and the Band tab.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandView, offlineLine } from '../../../app/src/ui/views/band-view.js';
import { render } from '../../../app/src/ui/html.js';
import { tabBar } from '../../../app/src/ui/components/tab-bar.js';

const NOW = new Date(2026, 11, 22, 21, 0);
const card = (state = {}) => bandView({ online: true, guest: null, continueId: null, now: NOW, rooms: [], member: null, ...state });
const labels = (markup) => [...String(markup).matchAll(/tab-bar__label">([^<]*)</g)].map((m) => m[1]);

// Rule: with nothing yet, the card says what a live room is and offers Join and Start.
test('the Live room card has its line, Join a room and Start a room', () => {
  const markup = String(card());
  assert.match(markup, /<h1>Band<\/h1>/);
  assert.match(markup, /<h2 [^>]*>[\s\S]*Live room<\/h2>/);
  assert.match(markup, /Play one setlist together\. When the leader changes the song, everyone follows\./);
  assert.match(markup, /<header[\s\S]*data-action="open-more"[\s\S]*<\/header>/);
  assert.deepEqual([...markup.split('</header>')[1].split('<dialog')[0].matchAll(/<button [^>]*>([^<]*)</g)].map((m) => m[1]), ['Join a room', 'Start a room']);
  assert.doesNotMatch(markup, /You are offline/);
});

// Rule (Band tab, "a guest setlist after the room"): the setlist's name, the room and the
// time, Play, Save to my library and Remove in a card of its own below Join and Start. Play reads Continue and leads to the
// remembered song. The names come from other people: shown as text, never as HTML.
test('the card shows the guest setlist after the room', () => {
  const guest = {
    id: 'guest', roomName: '<i>Barn</i>', receivedAt: new Date(2026, 11, 22, 18, 4).toISOString(),
    setlist: { id: 's', name: '<img src=x onerror=alert(1)>', songIds: ['a/1', 'b'] }, songs: [{ id: 'a/1' }, { id: 'b' }],
  };
  const markup = String(card({ guest }));
  const [shown] = markup.split('<dialog');
  assert.match(shown, /<h3 [^>]*>&lt;img src=x onerror=alert\(1\)&gt;<\/h3>/);
  assert.match(shown, /From the room &lt;i&gt;Barn&lt;\/i&gt;, today at 18:04</);
  assert.doesNotMatch(markup, /<img|<i>/);
  assert.match(shown, /href="#\/play\/guest\/a%2F1">[\s\S]*<\/svg>Play<[\s\S]*>Save to my library<[\s\S]*>Remove</);
  assert.match(shown, /Play one setlist together[\s\S]*pill-button--accent"[^>]*>Join a room<[\s\S]*>Start a room<[\s\S]*Setlist from your last room<[\s\S]*It stays on this device and plays offline/);
  assert.equal([...shown.matchAll(/pill-button--accent/g)].length, 1, 'only Join is filled');
  assert.match(String(card({ guest, continueId: 'b' })), /href="#\/play\/guest\/b">[\s\S]*<\/svg>Continue</);
});

// Rule (Band tab, "rooms you lead"): each with its name, state, PIN, who wants to join and
// Play at the room's current song (offline Continue at the remembered place) and Open room; neither Join nor Start (T-225). A nickname is text, never HTML.
test('the card shows the rooms this device leads', () => {
  const room = (pin, state) => /** @type {any} */ ({ room: { pin, name: `Room ${pin}`, songs: [{ id: 'a' }, { id: 'b/1' }, { id: 'c' }] }, continueId: 'c', state: { status: 'online', code: null, waiting: [], members: [], song: 1, ...state } });
  const markup = String(card({ rooms: [
    room('4821', { members: [{}, {}], waiting: [{ id: 'r', nickname: '<b>Zuzka</b>' }] }),
    room('5000', { status: 'offline', waiting: [], members: [{}] }),
    room('6000', { status: 'ended', code: 'room-ended' }),
  ] }));
  assert.match(markup, /Room 4821<[\s\S]*2 members<[\s\S]*aria-label="PIN 4821"[\s\S]*&lt;b&gt;Zuzka&lt;\/b&gt; wants to join<[\s\S]*href="#\/play\/room\/4821\/b%2F1">[\s\S]*Play<[\s\S]*href="#\/room\/4821">Open room</);
  assert.match(markup, /Room 5000<[\s\S]*Offline\. Connecting again…<[\s\S]*href="#\/play\/room\/5000\/c">[\s\S]*Continue<[\s\S]*href="#\/room\/5000"/);
  assert.match(markup, /Room 6000<[\s\S]*The room ended\.</);
  assert.doesNotMatch(markup, /#\/room\/6000|<b>|Play one setlist together/);
  assert.doesNotMatch(markup, />(Join|Start) a room</, 'one room at a time');
  assert.doesNotMatch(String(card({ rooms: [room('7000', { status: 'ended', code: 'left' })] })), /Room 7000/, 'ended by the leader here');
  assert.match(String(card({ rooms: [room('4821', { members: [{}], locked: true })] })), />1 member · Locked</);
  assert.match(String(card({ rooms: [room('6000', { status: 'ended', code: 'room-ended' })] })), /The room ended\.<[\s\S]*>Join a room</);
});

// Rule (Band tab, "a room you are in"): the room name, the state in words, Cancel while
// waiting, then Play and Leave room, and neither Join nor Start; its setlist shows once, not again as a guest setlist.
test('the card shows the room this device is in or waits for', () => {
  const guest = /** @type {any} */ ({ id: 'guest', roomName: 'Old', receivedAt: NOW.toISOString(), setlist: { id: 's', name: 'Gig' }, songs: [{ id: 'a' }] });
  const member = (changes) => /** @type {any} */ ({ status: 'in', online: true, name: '<b>Barn', nickname: 'Anna', setlist: 'kept', code: null, song: null, ...changes });
  const shown = (changes, kept = guest) => String(card({ member: member(changes), guest: kept })).split('<dialog')[0];
  const waiting = shown({ status: 'waiting', setlist: 'coming' });
  assert.match(waiting, /&lt;b&gt;Barn<[\s\S]*Waiting for the leader to let you in…<[\s\S]*>Cancel<[\s\S]*From the room Old,[\s\S]*>Play</);
  assert.doesNotMatch(waiting, /Leave room|<b>|>(Join|Start) a room</);
  const inside = shown({});
  assert.doesNotMatch(inside, /Save to my library/, 'only after the room');
  assert.match(inside, /Connected<[\s\S]*href="#\/play\/guest\/a">[\s\S]*>Leave room</);
  assert.doesNotMatch(inside, /From the room|>(Join|Start) a room</);
  assert.doesNotMatch(String(card({ online: false, member: member({ online: false }), guest })), /You are offline/);
  assert.match(shown({ online: false }), /Offline\. Connecting again…<[\s\S]*>Play</);
  assert.match(shown({ online: null }), /Connecting…</);
  const two = { ...guest, songs: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] };
  assert.match(shown({ song: 2 }, two), /href="#\/play\/guest\/c">[\s\S]*Play</, 'the song the room is at');
  assert.match(shown({ song: 2, online: false }, two), /href="#\/play\/guest\/a">/);
  const asking = shown({ status: 'asking', online: null, name: '', setlist: 'coming' }, null);
  assert.match(asking, /Joining a room<[\s\S]*Connecting…<[\s\S]*>Cancel</);
  assert.doesNotMatch(asking, />(Join|Start) a room</);
  assert.match(shown({ setlist: 'failed' }), /could not be saved on this device/);
  const coming = shown({ setlist: 'coming' });
  assert.match(coming, /Getting the setlist…<[\s\S]*>Leave room<[\s\S]*From the room Old,[\s\S]*>Play</, 'the older setlist under its own room');
  assert.equal([...coming.matchAll(/>Play</g)].length, 1);
  // After the end the card is as at first, with a line why; the setlist follows in its own card.
  assert.match(shown({ status: 'ended', code: 'removed' }), />Live room<[\s\S]*>The leader removed you from the room\.<[\s\S]*>Join a room<[\s\S]*From the room Old,/);
});

// Rule: Start a room without a key opens the key question, which says how to get one;
// Request access is an e-mail the user sends, nothing is sent by the app.
test('the band access key question says how to get a key', () => {
  const question = String(card()).split('<dialog')[1];
  assert.match(question, /Starting a room needs a band access key\. Joining a room does not\./);
  assert.match(question, /<button [^>]*data-dialog-submit>Continue<\/button>/);
  assert.match(question, /No key yet\?[\s\S]*Ask for a key by e-mail[\s\S]*<a [^>]*href="mailto:[^"]*subject=Live%20room[^"]*"[^>]*>Request access<\/a>/);
  assert.match(question, /data-dialog-safe[^>]*>Cancel</);
});

// Rule: without a network the card says so at once; the buttons stay enabled.
test('offline the card says that joining and starting need the internet', () => {
  const markup = String(card({ online: false }));
  assert.match(markup, /role="status"><p [^>]*>You are offline\. Connect to the internet to join or start a room\.<\/p>/);
  assert.doesNotMatch(markup, /disabled/);
  // Back online the line is emptied: a template, as render() refuses a plain ''.
  const place = /** @type {any} */ ({ innerHTML: String(offlineLine({ online: false, member: null, rooms: [] })) });
  render(place, offlineLine({ online: true, member: null, rooms: [] }));
  assert.equal(place.innerHTML, '');
  // A room this device leads says its own state.
  assert.equal(String(offlineLine({ online: false, member: null, rooms: /** @type {any} */ ([{ state: { status: 'offline' } }]) })), '');
});

// Rule: the three screens with the tab bar show the same three tabs.
test('the Band tab shows on every screen with the tab bar', () => {
  assert.deepEqual(labels(tabBar('songs')), ['Songs', 'Setlists', 'Band']);
  assert.deepEqual(labels(tabBar('setlists')), ['Songs', 'Setlists', 'Band']);
  assert.deepEqual(labels(card()), ['Songs', 'Setlists', 'Band']);
  assert.match(String(tabBar('band')), /href="#\/band" data-action="switch-tab" aria-current="page"/);
});
