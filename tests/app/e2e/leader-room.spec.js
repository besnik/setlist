// The leader's way through a live room (product spec live-room.md, *Start a room*, *Letting
// people in*, *Band tab*, *Following in play mode*; T-222, T-224): one walk from Start a room
// over playing with the band to the room's end. The room's
// server is played by the test: POST /api/room/create and the WebSocket. The app's client
// against the real server: tests/worker/runtime/app-client.test.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const ROOM = { pin: '4821', name: 'Barn gig', endsAt: '2100-01-01T10:00:00.000Z', leaderToken: 'test-leader-token' };

/** The room's server: refuses the first key as not valid, the second as expired, then plays a room with who waits and who is in. */
async function fakeRoom(page) {
  const room = { creates: 0, sent: [], waiting: [], members: [], song: 0, socket: null, people: () => {} };
  await page.route('**/api/room/create', (route) => {
    room.creates += 1;
    return room.creates <= 2
      ? route.fulfill({ status: 403, json: { error: { code: room.creates === 1 ? 'key-invalid' : 'key-expired' } } })
      : route.fulfill({ status: 201, json: ROOM });
  });
  room.people = () => room.socket.send(JSON.stringify({ type: 'people', leaderOnline: true, waiting: room.waiting, members: room.members }));
  await page.routeWebSocket(/\/api\/room\/socket/, (socket) => {
    room.socket = socket;
    socket.onMessage((text) => {
      if (text === 'ping') return socket.send('pong');
      const message = JSON.parse(String(text));
      room.sent.push(message);
      if (message.type === 'lead') socket.send(JSON.stringify({ type: 'room', ...ROOM, leaderToken: undefined, song: room.song, locked: false }));
      if (message.type === 'switch') {
        room.song = message.song;
        return socket.send(JSON.stringify({ type: 'song', song: message.song }));
      }
      if (message.type === 'lock') {
        if (message.locked) room.waiting = [];
        socket.send(JSON.stringify({ type: 'locked', locked: message.locked }));
      }
      if (message.type === 'end') return socket.close({ code: 1000, reason: 'room-ended' });
      const asked = room.waiting.find(({ id }) => id === message.requestId);
      if (asked) room.waiting = room.waiting.filter((each) => each !== asked);
      if (message.type === 'approve') room.members.push({ id: `m-${asked.id}`, nickname: asked.nickname, online: true, canSwitch: message.canSwitch });
      if (message.type === 'can-switch') room.members.find(({ id }) => id === message.memberId).canSwitch = message.canSwitch;
      if (message.type === 'remove') room.members = room.members.filter(({ id }) => id !== message.memberId);
      room.people();
    });
  });
  return room;
}

test('the leader creates a room, lets people in, gives the right to switch, removes a member, plays with the band, locks and ends the room', async ({ page }) => {
  const room = await fakeRoom(page);
  await page.addInitScript(() => {
    // One way to send the PIN in every browser: no share sheet, a clipboard that keeps the text.
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText: async (text) => { window.copied = text; } }) });
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const title = page.locator('.song-header h1');
  const request = (nickname) => page.getByRole('dialog', { name: `${nickname} wants to join` });
  const question = page.getByRole('dialog', { name: 'Band access key' });
  await page.goto('./#/band');

  await test.step('the name follows the setlist until it is typed; a refused key is asked for again', async () => {
    await button('Start a room').click();
    await question.getByRole('textbox').fill('K7QF-2MZD-9XPA');
    await question.getByRole('button', { name: 'Continue' }).click();
    const name = page.getByRole('textbox', { name: 'Room name' });
    await expect(name).toHaveValue('Campfire evening');
    await page.getByText('Sample setlist').click();
    await expect(name).toHaveValue('Sample setlist');
    await name.fill(' ');
    await button('Create room').click();
    await expect(page.getByText('Enter a name.')).toBeVisible();
    await name.fill('Barn gig');
    await page.getByText('Campfire evening').click();
    await expect(name).toHaveValue('Barn gig');
    await button('Create room').click();
    await expect(question.getByText('Invalid key.')).toBeVisible();
    await question.getByRole('textbox').fill('K7QF-2MZD-9XPB');
    await question.getByRole('button', { name: 'Continue' }).click();
    await expect(question.getByText('The key has expired. Request access to extend it.')).toBeVisible();
    await question.getByRole('textbox').fill('K7QF-2MZD-9XPC');
    await question.getByRole('button', { name: 'Continue' }).click();
  });

  await test.step('the room shows its PIN, kept on the device with its setlist', async () => {
    await expect(page.locator('.room-pin')).toHaveText('4821');
    await expect(page.getByText('Nobody yet.')).toBeVisible();
    await button('Copy link').click();
    await expect(button('Copied')).toBeVisible();
    expect(await page.evaluate(() => window.copied)).toBe(`Join our live room “Barn gig” in Play Setlist.\nPIN 4821 (in the app: Band → Join a room)\nNo app? ${new URL('/#/join/4821', page.url()).href}`);
    const [stored] = await inStore(page, 'rooms', 'getAll');
    expect(stored).toMatchObject(ROOM);
    expect(stored.songs.map(({ id }) => id)).toEqual(stored.setlist.songIds);
    expect(room.sent).toEqual([{ type: 'lead', token: ROOM.leaderToken }]);
  });

  await test.step('requests are asked about one by one; Later puts them off until Answer', async () => {
    room.waiting = [{ id: 'r1', nickname: 'Zuzka' }, { id: 'r2', nickname: 'Peťo' }, { id: 'r3', nickname: 'Eva' }];
    room.people();
    await expect(request('Zuzka').getByText('2 more waiting')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: '3 people want to join' })).toBeVisible();
    // A lost connection does not bring back a question that was put off.
    const connections = room.sent.length;
    await room.socket.close({ code: 1011, reason: 'lost' });
    await expect(page.getByText('Offline. Connecting again…')).toBeVisible();
    await expect.poll(() => room.sent.length).toBe(connections + 1);
    await expect(page.getByRole('heading', { name: '3 people want to join' })).toBeVisible();
    await page.waitForTimeout(600); // longer than the pause before a question
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await button('Answer').click();
    await request('Zuzka').getByLabel('Can switch songs for everyone').check();
    await button('Let in').click();
    await expect(request('Peťo')).toBeVisible();
    await button('Reject').click();
    await expect(request('Eva')).toBeVisible();
  });

  await test.step('a request that is gone closes its question', async () => {
    room.waiting = [];
    room.people();
    await expect(request('Eva')).toBeHidden();
    expect(room.sent.filter(({ type }) => type !== 'lead')).toEqual([{ type: 'approve', requestId: 'r1', canSwitch: true }, { type: 'reject', requestId: 'r2' }]);
  });

  await test.step('the right to switch is a toggle; Remove asks first', async () => {
    const right = button('Can switch: Zuzka');
    await expect(right).toHaveAttribute('aria-pressed', 'true');
    await right.click();
    await expect(right).toHaveAttribute('aria-pressed', 'false');
    await button('Remove Zuzka').click();
    room.people(); // the list is rendered again under the question
    await button('Cancel').click();
    await expect(button('Remove Zuzka')).toBeFocused();
    await expect(right).toBeVisible();
    await button('Remove Zuzka').click();
    await button('Remove').click();
    await expect(page.getByText('Nobody yet.')).toBeVisible();
    expect(room.sent.at(-1)).toEqual({ type: 'remove', memberId: 'm-r1' });
  });

  await test.step('Lock and Unlock on the room screen; the focus stays on the toggle', async () => {
    const lock = button('Lock room');
    await lock.click();
    await expect(page.getByText('Locked. Nobody else can join.')).toBeVisible();
    await expect(lock).toHaveAttribute('aria-pressed', 'true');
    await expect(lock).toBeFocused();
    await lock.click();
    await expect(button('Copy link')).toBeVisible();
    expect(room.sent.slice(-2)).toEqual([{ type: 'lock', locked: true }, { type: 'lock', locked: false }]);
  });

  await test.step('the Band screen shows the room over the same connection', async () => {
    room.waiting = [{ id: 'r4', nickname: 'Anna' }];
    await button('Back to Band').click();
    await expect(page.getByRole('heading', { name: 'Barn gig' })).toBeVisible();
    room.people();
    await expect(page.getByText('Anna wants to join')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(room.sent.filter(({ type }) => type === 'lead'), 'one more only after the lost connection').toHaveLength(2);
    await page.getByRole('link', { name: 'Open room' }).click();
    await expect(request('Anna')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  await test.step('Play is at the room\'s song and moves the band; a request only changes the Room button', async () => {
    const songs = (await inStore(page, 'rooms', 'getAll'))[0].songs;
    const panel = page.getByRole('dialog', { name: 'Barn gig', exact: true });
    room.song = 1;
    await room.socket.send(JSON.stringify({ type: 'song', song: 1 }));
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await expect(title).toHaveText(songs[1].title);
    await button('Next song').click();
    await expect(title).toHaveText(songs[2].title);
    await expect.poll(() => room.song).toBe(2);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await button('Room, Leading, Anna wants to join').click();
    await panel.getByRole('button', { name: 'Let in Anna' }).click();
    await expect(panel.getByRole('button', { name: 'Can switch: Anna' })).toHaveAttribute('aria-pressed', 'false');
    await panel.getByRole('button', { name: 'Can switch: Anna' }).click();
    await expect(panel.getByRole('button', { name: 'Can switch: Anna' })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(title, 'keys do not move the song behind the panel').toHaveText(songs[2].title);
  });

  await test.step('with the keys: B closes to the marked Play, on the room screen and on the Band screen', async () => {
    const play = page.getByRole('link', { name: 'Play', exact: true });
    const played = await title.textContent();
    await page.keyboard.press('b');
    await expect(page.locator('.room-pin')).toHaveText('4821');
    await expect(play).toBeFocused();
    await expect(play).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('b');
    await expect(page.getByRole('heading', { name: 'Live room' })).toBeVisible();
    await play.click();
    await expect(title).toHaveText(played);
    await page.keyboard.press('Backspace');
    await expect(play).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(title).toHaveText(played);
  });

  await test.step('the room ends while the leader plays: it is forgotten, and the leader plays on', async () => {
    const songs = (await inStore(page, 'rooms', 'getAll'))[0].songs;
    await room.socket.close({ code: 1000, reason: 'room-ended' });
    await expect(page.getByText('The room ended. You now switch songs only for yourself.')).toBeVisible();
    await expect.poll(() => inStore(page, 'rooms', 'getAll')).toEqual([]);
    await button('Previous song').click();
    await expect(title).toHaveText(songs[1].title);
    await page.locator('.song-header .key-chip').click();
    await page.locator('[data-action="transpose-up"]').click();
    await expect(page.locator('.transpose-panel__shift')).toContainText('+1');
    await button('Close').click();
    await expect(page.getByRole('heading', { name: 'Live room' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Barn gig' })).toHaveCount(0);
  });

  const startRoom = async () => {
    room.song = 0;
    await button('Start a room').click();
    await button('Create room').click();
    await expect(page.locator('.room-pin')).toHaveText('4821');
  };
  const endQuestion = page.getByRole('dialog', { name: 'End the room for everybody?' });

  await test.step('End room on the room screen asks first and leads to the Band screen, ready for a new room', async () => {
    await startRoom();
    await page.goto('./#/start-room');
    await expect(page.getByText('This device leads the live room')).toBeVisible();
    await page.getByRole('link', { name: 'Open room' }).click();
    await button('End room').click();
    await endQuestion.getByRole('button', { name: 'Cancel' }).click();
    await expect(button('End room')).toBeFocused();
    await button('End room').click();
    await endQuestion.getByRole('button', { name: 'End room' }).click();
    await expect(button('Start a room')).toBeVisible();
    await expect(page.getByText('The room ended.')).toHaveCount(0);
    expect(await inStore(page, 'rooms', 'getAll')).toEqual([]);
  });

  await test.step('End room in the room panel: the leader plays on, without a line about it', async () => {
    await startRoom();
    await page.getByRole('link', { name: 'Play', exact: true }).click();
    await button('Room, Leading').click();
    await button('End room').click();
    await endQuestion.getByRole('button', { name: 'End room' }).click();
    await expect(page.locator('[data-action="open-room-panel"]')).toHaveCount(0);
    await expect(page.getByText('The room ended.')).toHaveCount(0);
    const shown = await title.textContent();
    await button('Next song').click();
    await expect(title).not.toHaveText(shown);
  });
});
