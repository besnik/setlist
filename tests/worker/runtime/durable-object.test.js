// The test tooling runs Durable Objects (tests/worker/server.js; T-201): SQLite
// storage that lasts between calls, one object per name, WebSockets with
// hibernation and their attachments, and alarms. It runs the probe Worker in
// probe/index.js; the server's own Durable Objects get their tests with their tasks.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { startServer } from '../server.js';

let server;
before(async () => { server = await startServer({ dir: 'tests/worker/runtime/probe', main: 'index.js', durableObjects: { PROBE: 'Probe' } }); });
after(() => server?.dispose());

const count = async (room) => (await (await server.fetch(`/count?room=${room}`)).json()).value;

test('SQLite storage lasts between calls, one object per name', async () => {
  assert.equal(await count('a'), 1);
  assert.equal(await count('a'), 2);
  assert.equal(await count('b'), 1);
});

test('an alarm runs and changes the storage', async () => {
  assert.equal(await count('c'), 1);
  assert.equal((await server.fetch('/expire?room=c')).status, 204);
  // The alarm runs about 50 ms later; wait for it up to 2 s rather than a fixed time.
  const value = async () => (await (await server.fetch('/value?room=c')).json()).value;
  for (let waited = 0; (await value()) !== 0 && waited < 2000; waited += 25) await sleep(25);
  assert.equal(await value(), 0);
});

test('a WebSocket accepted for hibernation keeps its attachment and reaches every socket of the object (hibernation itself is not forced)', async () => {
  const open = async (nickname) => {
    const response = await server.fetch(`/?room=d&nickname=${nickname}`, { headers: { upgrade: 'websocket' } });
    assert.equal(response.status, 101);
    const socket = response.webSocket;
    socket.accept();
    return socket;
  };
  const next = (socket) => new Promise((resolve) => socket.addEventListener('message', (event) => resolve(event.data), { once: true }));
  const anna = await open('Anna');
  const ben = await open('Ben');
  const toBen = next(ben);
  const toAnna = next(anna);
  anna.send('hello');
  assert.equal(await toBen, 'Anna: hello');
  assert.equal(await toAnna, 'Anna: hello');
  anna.close();
  ben.close();
});
