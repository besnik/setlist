// A live room (live-room.md, *Start a room* and *Lifetime*; ADR P-0016): one Durable
// Object per room, created for each *Create room* with a new unique id (its id is the
// `room_id` of the Lobby's table `rooms`, by which Data Studio opens it). It keeps the
// room's fixed setlist and the hash of the leader token in its own SQLite storage.
// The current song and the right to switch (T-208) come later; a column they add
// reaches a room that lives through their deploy with ALTER TABLE.
//
// Joining (T-207; live-room.md, *Join a room* and *Letting people in*): the Worker hands
// the room every WebSocket for its PIN (join-room.js); the room accepts it for
// hibernation and the socket's first message says who it is (messages.js):
//   - `join` with a nickname: a request to join. It lives only in the socket's attachment,
//     so it is gone when the socket closes. The nickname is refused (`nickname-taken`)
//     when a member or another request uses it, letter case ignored, or it is "Leader".
//     The device gets `{ "type": "waiting", "name" }` (the room name confirms the room).
//   - `lead` with the leader token: the leader. It gets `{ "type": "room", "pin", "name",
//     "endsAt" }` and answers requests with `approve` or `reject` and the request's id.
//   - `rejoin` with a member's id and secret: a member comes back, without a new approval.
// On `approve` the room keeps the member (table `members`) and gives the device, once,
// `{ "type": "welcome", "memberId", "secret", "nickname", "name" }`; a member who comes
// back gets the same without the secret. On `reject` the device gets the error `rejected`
// and its socket is closed. A leader token or a member's secret the room does not know
// (e.g. of an older room whose PIN this room got) is answered `room-not-found`.
// Whenever who is in changes, everyone in gets `{ "type": "people", … }`: the leader the
// waiting requests in the order they came and the members, online or not; a member the
// members and whether the leader is online. A socket the room refuses gets one
// `{ "type": "error", "code" }` and is closed with code REFUSED; a wrong message of a
// socket that is in gets the error `bad-request` and stays open.
//
// Lifetime (T-206): a room ends at its `ends_at`, LIMITS.roomLifetimeHours after it was
// created, however active it is. Its alarm, set when it opens, runs `end()`: it closes
// the members' sockets, frees its PIN in the Lobby and deletes all its storage, the
// alarm included. *End room* (T-209), the admin (T-214) and a revoked key (T-213) end a
// room with the same `end()`. If the Lobby cannot be reached, the room is deleted all the
// same: the Lobby treats its PIN as free from `ends_at` on and drops the entry in its
// hourly check (lobby.js).
//
// Everything the room needs lives in its storage, never only in memory: the object is
// rebuilt on every wake (hibernation), so the constructor stays cheap.
//
// Table `room` — one row, the room itself:
//   id                INTEGER, the primary key: always 1
//   pin               TEXT: the room's PIN of 4 digits (the Lobby gave it)
//   name              TEXT: the room name, 1–40 characters (room-file.js)
//   key_label         TEXT: the label of the band access key that created the room
//   created_at        INTEGER: milliseconds since 1970 (UTC)
//   ends_at           INTEGER: created_at + LIMITS.roomLifetimeHours
//   leader_token_hash TEXT: SHA-256 of the leader token, 64 hex digits (token.js); the
//                     token itself is never stored
//   setlist_gz        BLOB: the Setlist file with the room's one setlist, written again
//                     from the checked records (room-file.js) and packed with gzip; it
//                     never changes. Compressed, so it always fits the 2 MB of one row.
//
// Table `members` — one row per member the leader let in (T-207):
//   id           TEXT, the primary key: a random UUID, the member's id in the room
//   nickname     TEXT: 1–24 characters, as the member wrote it (messages.js)
//   nickname_key TEXT, unique: the nickname in lower case, so no two members share it
//   secret_hash  TEXT: SHA-256 of the member's secret, 64 hex digits (token.js); the
//                secret itself is never stored
//   joined_at    INTEGER: when the leader let the member in, milliseconds since 1970 (UTC)
//
// A socket's attachment (it outlives hibernation, as the storage): `{ role: 'new' }` until
// its first message, then `{ role: 'waiting', requestId, nickname, askedAt }`,
// `{ role: 'member', memberId }` or `{ role: 'leader' }`.

import { DurableObject } from 'cloudflare:workers';
import { error } from './answers.js';
import { LOBBY_NAME } from './create-room.js';
import { refuseSocket } from './join-room.js';
import { PING, PONG, REFUSED, errorMessage, nicknameKey, readMessage, readNickname } from './messages.js';
import { SECRET_PATTERN, randomSecret, sameHash, sha256Hex } from './token.js';

const HASH_PATTERN = /^[0-9a-f]{64}$/;

/** The id of a member or a request: a UUID of Web Crypto. */
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class Room extends DurableObject {
  /**
   * Runs on every wake of the object, so it stays cheap: only the table, if missing.
   * @param {DurableObjectState} ctx
   * @param {object} env
   */
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS room (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      pin TEXT NOT NULL,
      name TEXT NOT NULL,
      key_label TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      ends_at INTEGER NOT NULL,
      leader_token_hash TEXT NOT NULL,
      setlist_gz BLOB NOT NULL
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      nickname TEXT NOT NULL,
      nickname_key TEXT NOT NULL UNIQUE,
      secret_hash TEXT NOT NULL,
      joined_at INTEGER NOT NULL
    )`);
    // The heartbeat is answered by the runtime, without waking the room (and free).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  /**
   * The room, or undefined when it never opened or has ended. After deleteAll() the
   * object lives on in memory without its tables until it is rebuilt, so it asks whether
   * the table is there.
   * @returns {{ pin: string, name: string, ends_at: number, leader_token_hash: string } | undefined}
   */
  #room() {
    const opened = this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'room'").toArray().length === 1;
    return opened ? /** @type {any} */ (this.sql.exec('SELECT pin, name, ends_at, leader_token_hash FROM room').toArray()[0]) : undefined;
  }

  /**
   * A WebSocket for the room's PIN (join-room.js): accepted for hibernation; its first
   * message says who it is. A room that has ended refuses it.
   * @param {Request} request
   * @returns {Response}
   */
  fetch(request) {
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return error('bad-request');
    if (!this.#room()) return refuseSocket('room-not-found');
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role: 'new' });
    return new Response(null, { status: 101, webSocket: client });
  }

  /**
   * A message of a socket (hibernation's handler).
   * @param {WebSocket} socket
   * @param {string | ArrayBuffer} data
   */
  async webSocketMessage(socket, data) {
    const room = this.#room();
    if (!room) return refuse(socket, 'room-not-found');
    const who = socket.deserializeAttachment() ?? { role: 'new' };
    const message = readMessage(data);
    if (message?.type === 'ping') return send(socket, PONG); // a heartbeat in another spelling
    if (who.role === 'new') {
      if (message?.type === 'join') return this.#join(socket, message, room);
      if (message?.type === 'lead') return this.#lead(socket, message, room);
      if (message?.type === 'rejoin') return this.#rejoin(socket, message, room);
      return refuse(socket, 'bad-request');
    }
    if (who.role === 'leader' && (message?.type === 'approve' || message?.type === 'reject')) {
      return message.type === 'approve' ? this.#approve(message.requestId, room) : this.#reject(message.requestId);
    }
    send(socket, errorMessage('bad-request'));
  }

  /**
   * A socket closed (hibernation's handler): its request is gone, or its member or the
   * leader is offline; everyone in learns it.
   * @param {WebSocket} socket
   */
  webSocketClose(socket) {
    // The room answers the close, or the device's close never finishes (its socket ends
    // with 1006 after a wait): the runtime does not answer it at our compatibility date.
    if (socket.readyState !== WebSocket.CLOSED) socket.close(1000);
    if (this.#room()) this.#sendPeople(socket);
  }

  /**
   * A socket failed (hibernation's handler): as if it closed.
   * @param {WebSocket} socket
   */
  webSocketError(socket) {
    if (this.#room()) this.#sendPeople(socket);
  }

  /**
   * `join`: a request to join with a nickname, which no member and no other request uses.
   * @param {WebSocket} socket
   * @param {{ nickname?: unknown }} message
   * @param {{ name: string }} room
   */
  #join(socket, message, room) {
    const read = readNickname(message.nickname);
    if (!read.ok) return refuse(socket, read.code);
    const key = nicknameKey(read.nickname);
    const member = this.sql.exec('SELECT 1 FROM members WHERE nickname_key = ?', key).toArray().length === 1;
    const asked = this.#open().some(({ who }) => who.role === 'waiting' && nicknameKey(who.nickname) === key);
    if (member || asked) return refuse(socket, 'nickname-taken');
    socket.serializeAttachment({ role: 'waiting', requestId: crypto.randomUUID(), nickname: read.nickname, askedAt: Date.now() });
    send(socket, JSON.stringify({ type: 'waiting', name: room.name }));
    this.#sendPeople();
  }

  /**
   * `lead`: the leader, proved by the leader token.
   * @param {WebSocket} socket
   * @param {{ token?: unknown }} message
   * @param {{ pin: string, name: string, ends_at: number, leader_token_hash: string }} room
   */
  async #lead(socket, message, room) {
    const token = typeof message.token === 'string' && SECRET_PATTERN.test(message.token) ? message.token : null;
    const valid = token !== null && sameHash(await sha256Hex(token), room.leader_token_hash);
    // While the hash was computed, the socket may have sent another first message.
    if (socket.deserializeAttachment()?.role !== 'new') return;
    if (!valid) return refuse(socket, 'room-not-found');
    socket.serializeAttachment({ role: 'leader' });
    send(socket, JSON.stringify({ type: 'room', pin: room.pin, name: room.name, endsAt: new Date(room.ends_at).toISOString() }));
    this.#sendPeople();
  }

  /**
   * `rejoin`: a member comes back with the id and the secret the room gave at approval.
   * @param {WebSocket} socket
   * @param {{ memberId?: unknown, secret?: unknown }} message
   * @param {{ name: string }} room
   */
  async #rejoin(socket, message, room) {
    const { memberId, secret } = message;
    const row = typeof memberId === 'string' && ID_PATTERN.test(memberId)
      ? this.sql.exec('SELECT nickname, secret_hash FROM members WHERE id = ?', memberId).toArray()[0]
      : undefined;
    const valid = row !== undefined && typeof secret === 'string' && SECRET_PATTERN.test(secret)
      && sameHash(await sha256Hex(secret), row.secret_hash);
    if (socket.deserializeAttachment()?.role !== 'new') return;
    // The member may have been let in again under a new id meanwhile: ask the table again.
    if (!valid || !this.#room() || this.sql.exec('SELECT 1 FROM members WHERE id = ?', memberId).toArray().length !== 1) {
      return refuse(socket, 'room-not-found');
    }
    socket.serializeAttachment({ role: 'member', memberId });
    send(socket, JSON.stringify({ type: 'welcome', memberId, nickname: row.nickname, name: room.name }));
    this.#sendPeople();
  }

  /**
   * `approve`: the leader lets a waiting device in. A request that is gone (its socket
   * closed) is ignored; the leader's list shows it gone.
   * @param {unknown} requestId
   * @param {{ name: string }} room
   */
  async #approve(requestId, room) {
    // The secret's hash first: nothing else runs between finding the request and keeping
    // the member, so no other message changes the request meanwhile.
    const secret = randomSecret();
    const secretHash = await sha256Hex(secret);
    if (!this.#room()) return;
    const request = this.#waiting(requestId);
    if (!request) return this.#sendPeople();
    const { socket, who } = request;
    const memberId = crypto.randomUUID();
    const kept = this.sql.exec(
      'INSERT INTO members (id, nickname, nickname_key, secret_hash, joined_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id',
      memberId, who.nickname, nicknameKey(who.nickname), secretHash, Date.now(),
    ).toArray().length === 1;
    if (!kept) {
      refuse(socket, 'nickname-taken');
      return this.#sendPeople(socket);
    }
    socket.serializeAttachment({ role: 'member', memberId });
    send(socket, JSON.stringify({ type: 'welcome', memberId, secret, nickname: who.nickname, name: room.name }));
    this.#sendPeople();
  }

  /**
   * `reject`: the leader does not let a waiting device in; its request is gone.
   * @param {unknown} requestId
   */
  #reject(requestId) {
    const request = this.#waiting(requestId);
    if (!request) return this.#sendPeople();
    refuse(request.socket, 'rejected');
    this.#sendPeople(request.socket);
  }

  /**
   * The open request with an id.
   * @param {unknown} requestId
   * @returns {{ socket: WebSocket, who: any } | undefined}
   */
  #waiting(requestId) {
    if (typeof requestId !== 'string') return undefined;
    return this.#open().find(({ who }) => who.role === 'waiting' && who.requestId === requestId);
  }

  /**
   * The open sockets with their attachments. A socket that is closing is still listed
   * (Prototype findings): it is left out, as is `closing`, the socket whose close is handled.
   * @param {WebSocket} [closing]
   * @returns {{ socket: WebSocket, who: any }[]}
   */
  #open(closing) {
    return this.ctx.getWebSockets()
      .filter((socket) => socket !== closing && socket.readyState === WebSocket.OPEN)
      .map((socket) => ({ socket, who: socket.deserializeAttachment() ?? { role: 'new' } }));
  }

  /**
   * Tells everyone in who is in: the leader gets the waiting requests (in the order they
   * came) and the members with their ids; a member gets the members' nicknames. Both
   * learn who is online, the leader included.
   * @param {WebSocket} [closing] a socket whose close is handled: it counts as gone
   */
  #sendPeople(closing) {
    const open = this.#open(closing);
    const online = new Set(open.filter(({ who }) => who.role === 'member').map(({ who }) => who.memberId));
    const leaderOnline = open.some(({ who }) => who.role === 'leader');
    const members = this.sql.exec('SELECT id, nickname FROM members ORDER BY joined_at, id').toArray()
      .map((row) => ({ id: row.id, nickname: row.nickname, online: online.has(row.id) }));
    const waiting = open.filter(({ who }) => who.role === 'waiting')
      .sort((a, b) => a.who.askedAt - b.who.askedAt)
      .map(({ who }) => ({ id: who.requestId, nickname: who.nickname }));
    const toLeader = JSON.stringify({ type: 'people', leaderOnline, waiting, members });
    const toMembers = JSON.stringify({ type: 'people', leaderOnline, members: members.map(({ nickname, online: on }) => ({ nickname, online: on })) });
    for (const { socket, who } of open) {
      if (who.role === 'leader') send(socket, toLeader);
      else if (who.role === 'member') send(socket, toMembers);
    }
  }

  /**
   * Opens the room with what the Worker checked and the Lobby gave, and sets its alarm
   * for `endsAt`. A room opens once: a second call throws (the row exists), so nothing
   * can replace its setlist, its token or its end.
   * @param {{ pin: string, name: string, keyLabel: string, createdAt: number, endsAt: number, leaderTokenHash: string, setlist: Uint8Array }} room
   */
  async open({ pin, name, keyLabel, createdAt, endsAt, leaderTokenHash, setlist }) {
    if (typeof leaderTokenHash !== 'string' || !HASH_PATTERN.test(leaderTokenHash)) throw new TypeError('A leader token hash is 64 hex digits.');
    if (!(setlist instanceof Uint8Array)) throw new TypeError('The setlist is gzip bytes.');
    this.sql.exec(
      'INSERT INTO room (id, pin, name, key_label, created_at, ends_at, leader_token_hash, setlist_gz) VALUES (1, ?, ?, ?, ?, ?, ?, ?)',
      pin, name, keyLabel, createdAt, endsAt, leaderTokenHash, setlist,
    );
    await this.ctx.storage.setAlarm(endsAt);
  }

  /** The alarm at `ends_at`: the room's time is over. */
  async alarm() {
    await this.end();
  }

  /**
   * Ends the room: closes every socket, frees the PIN in the Lobby and deletes all the
   * room's storage (the setlist, the name, the token's hash, the alarm). Ending a room
   * that has ended, or never opened, only deletes what is left.
   */
  async end() {
    // After deleteAll() the object lives on in memory without its table until it is
    // rebuilt, so a second end() asks whether the table is there.
    const opened = this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'room'").toArray().length === 1;
    const room = opened ? this.sql.exec('SELECT pin FROM room').toArray()[0] : undefined;
    // A socket that is closing is still listed (Prototype findings): only an open one is closed.
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState === WebSocket.OPEN) socket.close(1000, 'room-ended');
    }
    if (room) {
      try {
        await this.env.LOBBY.getByName(LOBBY_NAME).freePin(room.pin, this.ctx.id.toString());
      } catch (failure) {
        console.error('A room that ended could not free its PIN; the Lobby drops it by its time:', failure);
      }
    }
    // deleteAll() deletes the alarm too (at our compatibility date), so a room ended early
    // never wakes at its old time; if it throws, the alarm stays and the runtime retries.
    await this.ctx.storage.deleteAll();
  }
}

/**
 * Sends a text to a socket.
 * @param {WebSocket} socket
 * @param {string} text
 */
function send(socket, text) {
  // A socket that closed meanwhile is left alone: its close handler tells the others.
  if (socket.readyState === WebSocket.OPEN) socket.send(text);
}

/**
 * Refuses a socket or sends it away: one error message, then the close with REFUSED.
 * @param {WebSocket} socket
 * @param {string} code a code of `ERRORS` (limits.js)
 */
function refuse(socket, code) {
  if (socket.readyState !== WebSocket.OPEN) return;
  socket.send(errorMessage(code));
  socket.close(REFUSED, code);
}
