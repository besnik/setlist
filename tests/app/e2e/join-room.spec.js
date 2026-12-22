// The member's way through a live room (product spec live-room.md, *Join a room*, *Band
// tab*; T-223): one walk from a wrong PIN to leaving. The room's server is played by the
// test over the WebSocket. The app's client against the real server:
// tests/worker/runtime/app-client.test.js; the record of the room and what is said when:
// tests/app/unit/member-room.test.js, band-view.test.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';
import { setlistFile, uploadBody } from '../../worker/room-upload.js';

const NAME = 'Barn gig';
const SECRET = 'test-member-secret';

/** The room's server: answers a join with `answer`; the test lets people in by hand. */
async function fakeRoom(page) {
  const packed = Buffer.from(await uploadBody(setlistFile(3)));
  const room = { answer: 'room-not-found', sent: [], socket: null, letIn: () => {}, end: () => {} };
  const send = (message) => room.socket.send(JSON.stringify(message));
  const welcome = (secret) => send({ type: 'welcome', memberId: 'm1', secret, nickname: 'Zuzka', name: NAME, canSwitch: false, song: 0 });
  room.letIn = () => { welcome(SECRET); room.socket.send(packed); };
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

test('a member asks to join, is let in, plays the setlist, comes back after a restart and leaves', async ({ page }) => {
  const room = await fakeRoom(page);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const pin = page.getByRole('textbox', { name: 'PIN' });
  const nickname = page.getByRole('textbox', { name: 'Nickname' });
  const card = page.locator('.band-room');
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

  await test.step('let in, the setlist is on the device; Play closes to the Band screen', async () => {
    await button('Join').click();
    await expect(page.getByText('You asked to join as Zuzka.')).toBeVisible();
    room.letIn();
    await expect(page.getByRole('heading', { name: 'You are in' })).toBeVisible();
    await expect(page.getByText('Friday gig, 3 songs. The setlist is on this device and plays offline too.')).toBeVisible();
    expect((await inStore(page, 'guest', 'getAll'))[0].roomName).toBe(NAME);
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await expect(page.locator('.song-header h1')).toHaveText('Song 1');
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(page.locator('.song-header h1')).toHaveText('Song 2');
    await button('Close').click();
    await expect(card).toContainText('Connected');
    await expect(page.getByRole('link', { name: 'Continue' })).toHaveCount(1);
  });

  await test.step('after a restart the member comes back, its place and setlist kept', async () => {
    room.sent = [];
    await page.reload();
    await expect(card).toContainText('Connected');
    expect(room.sent).toEqual([{ type: 'rejoin', memberId: 'm1', secret: SECRET }]);
    await expect(page.getByRole('link', { name: 'Continue' })).toBeVisible();
    // One room at a time: a member can neither join nor start another.
    await expect(button('Join a room')).toHaveCount(0);
    await expect(button('Start a room')).toHaveCount(0);
    await page.goto('./#/start-room');
    await expect(page.getByText(`This device is in the live room “${NAME}”.`)).toBeVisible();
    await page.goto('./#/band');
  });

  await test.step('Leave room asks first; the setlist stays, the room is forgotten', async () => {
    const question = page.getByRole('dialog', { name: `Leave the room “${NAME}”?` });
    await button('Leave room').click();
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(button('Leave room')).toBeFocused();
    await button('Leave room').click();
    await question.getByRole('button', { name: 'Leave' }).click();
    await expect(page.getByText(`From the room ${NAME}`)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Continue' })).toBeVisible();
    await expect(button('Join a room')).toBeFocused();
    await expect.poll(() => room.sent.at(-1)).toEqual({ type: 'leave' });
    expect(await memberRecord()).toBeNull();
  });
});
