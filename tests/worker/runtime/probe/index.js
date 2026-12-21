// A probe Worker for the test tooling (tests/worker/server.js; T-201): one Durable
// Object with what the server's Lobby and Room use, SQLite storage, a WebSocket with
// hibernation and an alarm, so durable-object.test.js shows that the tooling runs them.
// It is no part of the server: the real Durable Objects come with T-203 and later.

import { DurableObject } from 'cloudflare:workers';

export class Probe extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS counter (name TEXT PRIMARY KEY, value INTEGER NOT NULL)');
  }

  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (request.headers.get('upgrade') === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ nickname: new URL(request.url).searchParams.get('nickname') });
      return new Response(null, { status: 101, webSocket: client });
    }
    if (pathname === '/count') {
      this.ctx.storage.sql.exec('INSERT INTO counter VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET value = value + 1', 'calls');
      return Response.json({ value: this.ctx.storage.sql.exec('SELECT value FROM counter WHERE name = ?', 'calls').one().value });
    }
    if (pathname === '/value') {
      return Response.json({ value: this.ctx.storage.sql.exec('SELECT value FROM counter WHERE name = ?', 'calls').toArray()[0]?.value ?? 0 });
    }
    if (pathname === '/expire') {
      await this.ctx.storage.setAlarm(Date.now() + 50);
      return new Response(null, { status: 204 });
    }
    return new Response('Not found', { status: 404 });
  }

  webSocketMessage(socket, message) {
    const { nickname } = socket.deserializeAttachment();
    for (const other of this.ctx.getWebSockets()) other.send(`${nickname}: ${message}`);
  }

  async alarm() {
    this.ctx.storage.sql.exec('DELETE FROM counter');
  }
}

export default {
  fetch(request, env) {
    const room = new URL(request.url).searchParams.get('room') ?? 'one';
    return env.PROBE.get(env.PROBE.idFromName(room)).fetch(request);
  },
};
