// The member's way through a live room (product spec live-room.md, *Join a room*, *Band
// tab*, *Following in play mode*; T-223, T-224): one walk from a wrong PIN over playing with
// the room to leaving and being removed. The room's server is played by the
// test over the WebSocket. The app's client against the real server:
// tests/worker/runtime/app-client.test.js; the record of the room and what is said when:
// tests/app/unit/member-room.test.js, band-view.test.js, room-song.test.js, play-room.test.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';
import { setlistFile, uploadBody } from '../../worker/room-upload.js';

const NAME = 'Barn gig';
const SECRET = 'test-member-secret';

/** The room's server: answers a join with `answer`; the test lets people in by hand. */
async function fakeRoom(page) {
  const packed = Buffer.from(await uploadBody(setlistFile(3)));
  const room = { answer: 'room-not-found', sent: [], socket: null, song: 0, letIn: () => {}, end: () => {}, send: (_message) => {}, moveTo: (_song) => {} };
  const send = (message) => room.socket.send(JSON.stringify(message));
  const welcome = (secret) => send({ type: 'welcome', memberId: 'm1', secret, nickname: 'Zuzka', name: NAME, canSwitch: false, song: room.song });
  room.send = send;
  room.moveTo = (song) => { room.song = song; send({ type: 'song', song }); };
  room.letIn = (setlist = packed) => { welcome(SECRET); room.socket.send(setlist); };
  room.end = (code, reason) => room.socket.close({ code, reason });
  await page.routeWebSocket(/\/api\/room\/socket/, (socket) => {
    room.socket = socket;
    socket.onMessage((text) => {
      if (text === 'ping') return socket.send('pong');
      const message = JSON.parse(String(text));
      room.sent.push(message);
      if (message.type === 'rejoin') welcome();
      if (message.type === 'join' && room.answer === 'waiting') send({ type: 'waiting', name: NAME });
      else if (message.type === 'join') room.end(4000, room.answer);
    });
  });
  return room;
}

test('a member asks to join, is let in, plays with the room, comes back after a restart and leaves', async ({ page }) => {
  const room = await fakeRoom(page);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const play = page.getByRole('link', { name: 'Play', exact: true });
  const pin = page.getByRole('textbox', { name: 'PIN' });
  const nickname = page.getByRole('textbox', { name: 'Nickname' });
  const card = page.locator('.band-room');
  const title = page.locator('.song-header h1');
  const panel = page.getByRole('dialog', { name: NAME, exact: true });
  const memberRecord = () => page.evaluate(() => localStorage.getItem('setlist.memberRoom'));
  await page.addInitScript(() => localStorage.setItem('setlist.nickname', 'Anna'));
  await page.goto('./#/band');

  await test.step('both fields are needed; the PIN leads on to the nickname', async () => {
    await button('Join a room').click();
    await expect(pin).toBeFocused();
    await expect(nickname, 'the nickname of Settings').toHaveValue('Anna');
    await nickname.fill('');
    await button('Join').click();
    await expect(page.getByText('Enter the 4 digits of the PIN.')).toBeVisible();
    await expect(page.getByText('Enter a nickname.')).toBeVisible();
    await pin.pressSequentially('48x21');
    await expect(pin).toHaveValue('4821');
    await expect(nickname).toBeFocused();
    expect(room.sent).toEqual([]);
  });

  await test.step('a refusal keeps what was typed and leads to the field to correct', async () => {
    await nickname.fill('Zuzka');
    await nickname.press('Enter');
    await expect(page.getByText('No live room has this PIN. Check it with your leader.')).toBeVisible();
    await expect(pin).toBeFocused();
    await expect(pin).toHaveValue('4821');
    room.answer = 'nickname-taken';
    await button('Join').click();
    await expect(page.getByText('Somebody in this room already uses this nickname. Choose another.')).toBeVisible();
    await expect(nickname).toBeFocused();
  });

  await test.step('the request waits, also on the Band screen; the leader rejects it', async () => {
    room.answer = 'waiting';
    await button('Join').click();
    await expect(page.getByRole('heading', { name: NAME })).toBeVisible();
    await expect(page.getByText('You asked to join as Zuzka.')).toBeVisible();
    await expect(page.locator('#join-step')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(card).toContainText('Waiting for the leader to let you in…');
    room.end(4000, 'rejected');
    await expect(page.getByText('The leader did not let you in.')).toBeVisible();
    await expect(card).toHaveCount(0);
    expect(await memberRecord()).toBeNull();
  });

  await test.step('Cancel takes a request back', async () => {
    await button('Join a room').click();
    await expect(page.getByText('The leader did not let you in.')).toHaveCount(0);
    await pin.fill('4821');
    await nickname.fill('Zuzka');
    await button('Join').click();
    await button('Cancel').click();
    await expect(button('Join')).toBeVisible();
    await expect(pin).toHaveValue('4821');
  });

  await test.step('the link to join fills in the PIN and joins nothing by itself', async () => {
    const asked = room.sent.length;
    await page.goto('./#/join/1234');
    await expect(pin).toHaveValue('1234');
    await expect(nickname).toHaveValue('Anna');
    await expect(button('Join')).toBeFocused();
    await page.evaluate(() => localStorage.removeItem('setlist.nickname'));
    await page.goto('./#/join/4821');
    await expect(pin).toHaveValue('4821');
    await expect(nickname).toBeFocused();
    expect(room.sent).toHaveLength(asked);
    await nickname.fill('Zuzka');
  });

  await test.step('let in, the setlist is on the device; Play closes to the Band screen', async () => {
    await button('Join').click();
    await expect(page.getByText('You asked to join as Zuzka.')).toBeVisible();
    room.letIn();
    await expect(page.getByRole('heading', { name: 'You are in' })).toBeVisible();
    await expect(page.getByText('Friday gig, 3 songs. The setlist is on this device and plays offline too.')).toBeVisible();
    expect((await inStore(page, 'guest', 'getAll'))[0].roomName).toBe(NAME);
    room.moveTo(1);
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await expect(title, 'the song the room is at').toHaveText('Song 2');
  });

  await test.step('play mode follows the room until the member\'s own move, and again after Follow', async () => {
    room.moveTo(2);
    await expect(title).toHaveText('Song 3');
    expect(await page.evaluate(() => location.hash)).toMatch(/^#\/play\/guest\//);
    await button('Previous song').click();
    await expect(title).toHaveText('Song 2');
    await expect(button('Follow · 3 / 3')).toBeVisible();
    room.moveTo(0);
    await expect(button('Follow · 1 / 3'), 'the room moves on alone').toBeVisible();
    await expect(title).toHaveText('Song 2');
    await button('Follow · 1 / 3').click();
    await expect(title).toHaveText('Song 1');
    await expect(button('Follow · 1 / 3')).toHaveCount(0);
    expect(room.sent.filter(({ type }) => type === 'switch')).toEqual([]);
  });

  await test.step('with the keys: Enter follows again, B closes to the marked Play, Enter plays on', async () => {
    await page.keyboard.press('Enter');
    await expect(title, 'Follow does not show: nothing').toHaveText('Song 1');
    await page.keyboard.press('PageDown');
    await expect(title).toHaveText('Song 2');
    await expect(button('Follow · 1 / 3')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(title).toHaveText('Song 1');
    await expect(button('Follow · 1 / 3')).toHaveCount(0);
    await page.keyboard.press('b');
    await expect(play).toBeFocused();
    await expect(play).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Enter');
    await expect(title).toHaveText('Song 1');
  });

  await test.step('with the right to switch a move is the room\'s, also from the panel; a refused one stays the member\'s own', async () => {
    room.send({ type: 'right', canSwitch: true });
    await button('Next song').click();
    await expect.poll(() => room.sent.at(-1)).toEqual({ type: 'switch', song: 1 });
    room.moveTo(1);
    await button('Room, Can switch').click();
    await panel.getByRole('button', { name: 'Song 3' }).click();
    await expect(panel).toHaveCount(0);
    await expect(title).toHaveText('Song 3');
    await expect.poll(() => room.sent.at(-1)).toEqual({ type: 'switch', song: 2 });
    room.send({ type: 'right', canSwitch: false });
    room.send({ type: 'error', code: 'not-allowed' });
    await expect(button('Follow · 2 / 3')).toBeVisible();
    await expect(title).toHaveText('Song 3');
    await button('Follow · 2 / 3').click();
    await expect(title).toHaveText('Song 2');
  });

  await test.step('a lost connection changes nothing; back online the member is at the room\'s song', async () => {
    room.song = 0;
    await room.socket.close({ code: 1011, reason: 'lost' });
    await expect(button('Room, Offline. Connecting again…')).toBeVisible();
    await button('Next song').click();
    await expect(title).toHaveText('Song 3');
    await expect(button('Room, Following')).toBeVisible();
    await expect(title).toHaveText('Song 1');
    room.moveTo(1);
    await expect(title).toHaveText('Song 2');
    await button('Close').click();
    await expect(card).toContainText('Connected');
  });

  await test.step('after a restart the member comes back, its place and setlist kept', async () => {
    room.sent = [];
    await page.reload();
    await expect(card).toContainText('Connected');
    expect(room.sent).toEqual([{ type: 'rejoin', memberId: 'm1', secret: SECRET }]);
    await expect(play).toHaveCount(1);
    // One room at a time: a member can neither join nor start another.
    await expect(button('Join a room')).toHaveCount(0);
    await expect(button('Start a room')).toHaveCount(0);
    await page.goto('./#/start-room');
    await expect(page.getByText(`This device is in the live room “${NAME}”.`)).toBeVisible();
    await page.goto('./#/band');
  });

  await test.step('Leave room asks first, on the card and in the panel of play mode; the setlist stays, the room is forgotten', async () => {
    const question = page.getByRole('dialog', { name: `Leave the room “${NAME}”?` });
    await button('Leave room').click();
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(button('Leave room')).toBeFocused();
    await play.click();
    await button('Room, Following').click();
    await panel.getByRole('button', { name: 'Leave room' }).click();
    await expect(question).toBeVisible();
    room.send({ type: 'people', leaderOnline: false, members: [{ nickname: 'Eva', online: true }] });
    room.send({ type: 'right', canSwitch: true });
    await expect(button('Room, Can switch')).toHaveCount(1);
    await expect(page.locator('#error-notice[open]'), 'the room changes while the Leave question is open').toHaveCount(0);
    await question.getByRole('button', { name: 'Leave' }).click();
    await expect(page.getByRole('button', { name: /^Room/ })).toHaveCount(0);
    await expect(title).toHaveText('Song 2');
    await expect(page.getByText('You now switch songs only for yourself.')).toHaveCount(0);
    await button('Close').click();
    await expect(page.getByText(`From the room ${NAME}`)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Continue' })).toBeVisible();
    await expect(button('Join a room')).toBeVisible();
    await expect.poll(() => room.sent.at(-1)).toEqual({ type: 'leave' });
    expect(await memberRecord()).toBeNull();
  });

  await test.step('removed while playing: the member plays on, and a line says why until it is closed', async () => {
    const line = page.getByText('The leader removed you from the room. You now switch songs only for yourself.');
    await button('Join a room').click();
    await pin.fill('4821');
    await nickname.fill('Zuzka');
    await button('Join').click();
    await expect(page.getByText('You asked to join as Zuzka.')).toBeVisible();
    room.letIn();
    await play.click();
    await button('Room, Following').click();
    await room.end(4000, 'removed');
    await expect(line).toBeVisible();
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Room/ })).toHaveCount(0);
    await button('Next song').click();
    await expect(title).toHaveText('Song 3');
    await expect(line).toBeVisible();
    await button('Close message').click();
    await expect(line).toHaveCount(0);
    await button('Close').click();
    await expect(page.getByText('The leader removed you from the room.'), 'said once').toHaveCount(0);
    await expect(page.locator('.band-card a:focus'), 'closed by a tap: nothing is marked').toHaveCount(0);
  });

  await test.step('the room ends on the Band screen: the mark stays on Play, now of the setlist kept', async () => {
    await button('Join a room').click();
    await pin.fill('4821');
    await nickname.fill('Zuzka');
    await button('Join').click();
    await expect(page.getByText('You asked to join as Zuzka.')).toBeVisible();
    room.song = 0;
    room.letIn();
    await play.click();
    await button('Room, Following').waitFor();
    await page.keyboard.press('Backspace');
    await expect(card.locator('[data-action="play-guest"]')).toBeFocused();
    await room.end(1000, 'room-ended');
    await expect(card).toHaveCount(0);
    await expect(page.locator('[data-action="play-guest"]')).toBeFocused();
  });

  await test.step('a new setlist that arrives while the older one plays is shown', async () => {
    const newer = setlistFile(3);
    newer.songs = newer.songs.map((item, index) => ({ ...item, id: `6f1a7b2d-0000-4000-8000-00000000000${index}`, title: `New ${index + 1}` }));
    newer.setlists[0].songIds = newer.songs.map((item) => item.id);
    await button('Join a room').click();
    await pin.fill('4821');
    await nickname.fill('Zuzka');
    await button('Join').click();
    await expect(page.getByText('You asked to join as Zuzka.')).toBeVisible();
    await page.keyboard.press('Escape');
    await play.click();
    await expect(title).toHaveText('Song 1');
    room.song = 0;
    room.letIn(Buffer.from(await uploadBody(newer)));
    await expect(button('Room, Following')).toBeVisible();
    await expect(title).toHaveText('New 1');
  });
});
