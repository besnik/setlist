// A live room (live-room.md, *Start a room* and *Lifetime*; ADR P-0016): one Durable
// Object per room, created for each *Create room* with a new unique id (its id is the
// `room_id` of the Lobby's table `rooms`, by which Data Studio opens it). It keeps the
// room's fixed setlist, the hash of the leader token, the current song and its members
// in its own SQLite storage. Rooms live in production, also through a deploy: a new
// column of a table reaches them only with ALTER TABLE (as `#addMissingColumns` of the
// Lobby), never by a change of CREATE TABLE alone.
//
// Joining (T-207; live-room.md, *Join a room* and *Letting people in*): the Worker hands
// the room every WebSocket for its PIN (join-room.js); the room accepts it for
// hibernation and the socket's first message says who it is (messages.js):
//   - `join` with a nickname: a request to join. It lives only in the socket's attachment,
//     so it is gone when the socket closes. The nickname is refused (`nickname-taken`)
//     when a member or another request uses it (`nicknameKey`), or it is a word for the leader ("Leader", "Kapelník", "Bandleader").
//     The device gets `{ "type": "waiting", "name" }` (the room name confirms the room).
//   - `lead` with the leader token: the leader. It gets `{ "type": "room", "pin", "name",
//     "endsAt", "song" }` and answers requests with `approve` (with `canSwitch`, the right
//     to switch, or without) or `reject` and the request's id.
//   - `rejoin` with a member's id and secret: a member comes back, without a new approval.
// On `approve` the room keeps the member (table `members`) and gives the device, once,
// `{ "type": "welcome", "memberId", "secret", "nickname", "name", "canSwitch", "song" }`
// and then the setlist (below); a member who comes back gets the same `welcome` without
// the secret, and no setlist unless it asks. On `reject` the device gets the error
// `rejected` and its socket is closed. A leader token or a member's secret the room does not know
// (e.g. of an older room whose PIN this room got) is answered `room-not-found`.
// Whenever who is in changes, everyone in gets `{ "type": "people", … }`: the leader the
// waiting requests in the order they came and the members, online or not; a member the
// members and whether the leader is online. A socket the room refuses gets one
// `{ "type": "error", "code" }` and is closed with code REFUSED; a wrong message of a
// socket that is in gets the error `bad-request` and stays open.
//
// Switching songs (T-208; live-room.md, *Switching songs*): the room has one current song,
// a position in its fixed setlist from 0 (`song`), at first 0. The leader and a member
// with the right send `{ "type": "switch", "song" }`; the room keeps it and everyone in
// (the leader and the members, not the waiting) gets `{ "type": "song", "song" }`, the
// sender too. A member without the right gets the error `not-allowed` and the room stays.
// The leader gives or takes the right with `{ "type": "can-switch", "memberId",
// "canSwitch" }`: the member's devices get `{ "type": "right", "canSwitch" }`, the
// leader's list of people shows it. The room never waits for the leader: a member with
// the right switches while the leader is offline.
//
// Lock, end, leave (T-209; live-room.md, *Lock, end, leave*): the leader locks the room
// with `{ "type": "lock", "locked": true }` (and opens it with `false`). While it is
// locked a `join` is refused `room-locked` and every waiting request is sent away with the
// same error; members and the leader come back as usual. The leader's devices get
// `{ "type": "locked", "locked" }` (the leader's `room` says it too). `{ "type": "end" }`
// of the leader ends the room for everybody (`end()`, below). A member leaves with
// `{ "type": "leave" }`, or the leader removes one with `{ "type": "remove", "memberId" }`:
// the member's row is deleted, so its id and secret no longer let it back (a later
// `rejoin` is answered `room-not-found`) and its nickname is free; its open sockets are
// closed — with 1000 and the reason `left` for the one who left, refused with `removed`
// for a member removed — and everyone in learns who is in.
//
// The setlist (T-208): the room's Setlist file as gzip bytes, exactly as it keeps them,
// in one binary message — the room's only binary message. A member gets it once right
// after its first `welcome`; anyone in may ask for it again with `{ "type": "setlist" }`
// (e.g. a device that lost it), so a member coming back after a lost connection does not
// download it each time.
//
// Lifetime (T-206): a room ends at its `ends_at`, LIMITS.roomLifetimeHours after it was
// created, however active it is. Its alarm, set when it opens, runs `end()`: it closes
// the members' sockets, frees its PIN in the Lobby and deletes all its storage, the
// alarm included. *End room* (T-209, `end` of the leader), the admin (T-214) and a
// revoked key (T-213) end a room with the same `end()`. If the Lobby cannot be reached, the room is deleted all the
// same: the Lobby treats its PIN as free from `ends_at` on and drops the entry in its
// hourly check (lobby.js).
//
// Protection against abuse (T-210; live-room.md, *Limits*): open sockets are limited
// by who they are, so no kind takes the place of another: at most
// LIMITS.silentSocketsPerRoom that have not said who they are (one more refuses the oldest
// of them as `room-full`) and LIMITS.socketsPerPerson of the leader and of each member (one
// more closes the person's oldest one with 1000 and the reason `replaced`: a connection that
// died, or one too many tabs, whose app tries again after its longest wait). It needs no timer, which would keep the room awake.
// A socket the room has closed is not listened to any more. A message longer than LIMITS.messageBytes closes
// its socket with `too-big`, and more than LIMITS.messagesPerMember messages of one
// socket in LIMITS.messagesWindowSeconds close it with `too-many-tries`: the app never
// comes near either, so only a flood is stopped, before it uses up Cloudflare's free
// limits. A `join` is refused `room-full` while the room has LIMITS.membersPerRoom members
// or LIMITS.waitingRequestsPerRoom waiting requests; an `approve` in a full room sends the
// request away with `room-full` and tells the leader the same error. No limit counts the
// requests of one address: a band on the Wi-Fi of a club shares one (address.js).
//
// Statistics (T-211; live-room.md, *Privacy*): the room counts in its own row the members
// let in, the songs switched (in the same write as the current song), the sockets and
// requests refused as full and the sockets closed for a flood of messages. Refusals are
// written at most once a minute, as in the Lobby: those in between wait in memory for the
// next write or the end (the last ones may be lost when the room hibernates). When it ends,
// `end()` reports them to the Lobby with its PIN in one call (`endRoom` of lobby.js), and
// the Lobby adds them to the day the room was created. Counts only: no nickname leaves.
//
// Everything the room needs lives in its storage, never only in memory: the object is
// rebuilt on every wake (hibernation), so the constructor stays cheap.
//
// The tables below are also in the server reference docs/product/live-room-server.md
// (*Data model*): a change of a table updates it in the same PR, and a unit test
// (tests/worker/unit/server-reference.test.js) checks that it names every column.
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
//   song_count        INTEGER: the songs of the setlist, 1–LIMITS.songsPerSetlist
//   current_song      INTEGER: the current song, its position in the setlist from 0 (T-208)
//   locked            INTEGER: 1 while the leader has locked the room, else 0 (T-209)
//   members_joined    INTEGER: members the leader let in (T-211, the statistics)
//   songs_switched    INTEGER: songs switched (T-211)
//   refused_room_full INTEGER: sockets and requests refused as full (T-211)
//   refused_messages  INTEGER: sockets closed for a message too big or too many (T-211)
//
// Table `members` — one row per member the leader let in and that has not left or been
// removed (T-207, T-209):
//   id           TEXT, the primary key: a random UUID, the member's id in the room
//   nickname     TEXT: 1–24 characters, as the member wrote it (messages.js)
//   nickname_key TEXT, unique: what is seen of the nickname, in lower case (`nicknameKey`), so no two members share it
//   secret_hash  TEXT: SHA-256 of the member's secret, 64 hex digits (token.js); the
//                secret itself is never stored
//   joined_at    INTEGER: when the leader let the member in, milliseconds since 1970 (UTC)
//   can_switch   INTEGER: 1 when the member has the right to switch songs, else 0 (T-208)
//
// A socket's attachment (it outlives hibernation, as the storage): `{ role: 'new' }` until
// its first message, then `{ role: 'waiting', requestId, nickname, askedAt, device }`,
// `{ role: 'member', memberId }` or `{ role: 'leader' }`; each may also hold `rate`,
// `{ start, count }`, the socket's messages in its current window (T-210), which a new
// role keeps (`attach`).

import { DurableObject } from 'cloudflare:workers';
import { error } from './answers.js';
import { LOBBY_NAME } from './create-room.js';
import { refuseSocket } from './join-room.js';
import { LIMITS } from './limits.js';
import { PING, PONG, REFUSED, REPLACED, errorMessage, nicknameKey, readMessage, readNickname, tooBig } from './messages.js';
import { SECRET_PATTERN, randomSecret, sameHash, sha256Hex } from './token.js';

const MINUTE = 60 * 1000;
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
      setlist_gz BLOB NOT NULL,
      song_count INTEGER NOT NULL,
      current_song INTEGER NOT NULL DEFAULT 0,
      locked INTEGER NOT NULL DEFAULT 0,
      members_joined INTEGER NOT NULL DEFAULT 0,
      songs_switched INTEGER NOT NULL DEFAULT 0,
      refused_room_full INTEGER NOT NULL DEFAULT 0,
      refused_messages INTEGER NOT NULL DEFAULT 0
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      nickname TEXT NOT NULL,
      nickname_key TEXT NOT NULL UNIQUE,
      secret_hash TEXT NOT NULL,
      joined_at INTEGER NOT NULL,
      can_switch INTEGER NOT NULL DEFAULT 0
    )`);
    /** @type {Partial<Record<RefusalColumn, { waiting: number, writtenAt: number }>>} refusals not written yet and the last write */
    this.refusals = {};
    // The heartbeat is answered by the runtime, without waking the room (and free).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  /**
   * The room, or undefined when it never opened or has ended. After deleteAll() the
   * object lives on in memory without its tables until it is rebuilt, so it asks whether
   * the table is there.
   * @returns {RoomRow | undefined}
   */
  #room() {
    const opened = this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'room'").toArray().length === 1;
    return opened ? /** @type {any} */ (this.sql.exec('SELECT pin, name, ends_at, leader_token_hash, song_count, current_song, locked FROM room').toArray()[0]) : undefined;
  }

  /**
   * A WebSocket for the room's PIN (join-room.js): accepted for hibernation; its first
   * message says who it is. A room that has ended refuses it. The oldest sockets that have
   * not said who they are make place for it.
   * @param {Request} request
   * @returns {Response}
   */
  fetch(request) {
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return error('bad-request');
    if (!this.#room()) return refuseSocket('room-not-found');
    for (const silent of this.#oldestOver(LIMITS.silentSocketsPerRoom - 1, ({ role }) => role === 'new')) {
      this.#countRefusal('refused_room_full');
      refuse(silent, 'room-full');
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role: 'new', since: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }

  /**
   * A message of a socket (hibernation's handler).
   * @param {WebSocket} socket
   * @param {string | ArrayBuffer} data
   */
  async webSocketMessage(socket, data) {
    // What a socket sends after the room closed it is dropped, before any work.
    if (socket.readyState !== WebSocket.OPEN) return;
    const room = this.#room();
    if (!room) return refuse(socket, 'room-not-found');
    const who = socket.deserializeAttachment() ?? { role: 'new' };
    if (tooBig(data)) {
      this.#countRefusal('refused_messages');
      return refuse(socket, 'too-big');
    }
    if (!countMessage(socket, who, Date.now())) {
      this.#countRefusal('refused_messages');
      return refuse(socket, 'too-many-tries');
    }
    const message = readMessage(data);
    if (message?.type === 'ping') return send(socket, PONG); // a heartbeat in another spelling
    if (who.role === 'new') {
      if (message?.type === 'join') return this.#join(socket, message, room);
      if (message?.type === 'lead') return this.#lead(socket, message, room);
      if (message?.type === 'rejoin') return this.#rejoin(socket, message, room);
      return refuse(socket, 'bad-request');
    }
    if (who.role === 'leader') {
      if (message?.type === 'approve') return this.#approve(socket, message, room);
      if (message?.type === 'reject') return this.#reject(message.requestId);
      if (message?.type === 'can-switch') return this.#setRight(socket, message);
      if (message?.type === 'lock') return this.#lock(socket, message);
      if (message?.type === 'remove') return this.#remove(socket, message);
      if (message?.type === 'end') return this.end();
    }
    if (who.role === 'member' && message?.type === 'leave') return this.#leave(who.memberId);
    if (who.role === 'leader' || who.role === 'member') {
      if (message?.type === 'switch') return this.#switch(socket, message, who, room);
      if (message?.type === 'setlist') return this.#sendSetlist(socket);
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
    // Nobody knew of a socket that had not said who it is.
    if (socket.deserializeAttachment()?.role === 'new') return;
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
   * A locked room refuses it first, then a full one (members or waiting requests), so
   * neither tells anything about its nicknames. A device that asks again (its connection
   * died, which the room may not know yet) names itself by its random `device` id: its
   * older request goes first, so it neither holds the nickname nor stands in the list twice.
   * @param {WebSocket} socket
   * @param {{ nickname?: unknown, device?: unknown }} message
   * @param {RoomRow} room
   */
  #join(socket, message, room) {
    const { device } = message;
    if (device !== undefined && !(typeof device === 'string' && ID_PATTERN.test(device))) return refuse(socket, 'bad-request');
    for (const { socket: older, who } of this.#open()) {
      if (device !== undefined && who.role === 'waiting' && who.device === device) older.close(1000);
    }
    if (room.locked === 1) return refuse(socket, 'room-locked');
    const full = this.#memberCount() >= LIMITS.membersPerRoom
      || this.#open().filter(({ who }) => who.role === 'waiting').length >= LIMITS.waitingRequestsPerRoom;
    if (full) {
      this.#countRefusal('refused_room_full');
      return refuse(socket, 'room-full');
    }
    const read = readNickname(message.nickname);
    if (!read.ok) return refuse(socket, read.code);
    const key = nicknameKey(read.nickname);
    const member = this.sql.exec('SELECT 1 FROM members WHERE nickname_key = ?', key).toArray().length === 1;
    const asked = this.#open().some(({ who }) => who.role === 'waiting' && nicknameKey(who.nickname) === key);
    if (member || asked) return refuse(socket, 'nickname-taken');
    attach(socket, { role: 'waiting', requestId: crypto.randomUUID(), nickname: read.nickname, askedAt: Date.now(), device });
    send(socket, JSON.stringify({ type: 'waiting', name: room.name }));
    this.#sendPeople();
  }

  /**
   * `lead`: the leader, proved by the leader token.
   * @param {WebSocket} socket
   * @param {{ token?: unknown }} message
   * @param {RoomRow} room
   */
  async #lead(socket, message, room) {
    const token = typeof message.token === 'string' && SECRET_PATTERN.test(message.token) ? message.token : null;
    const valid = token !== null && sameHash(await sha256Hex(token), room.leader_token_hash);
    // While the hash was computed, the socket may have closed or sent another first message.
    if (socket.readyState !== WebSocket.OPEN || socket.deserializeAttachment()?.role !== 'new') return;
    // The room may have ended meanwhile.
    if (!valid || !this.#room()) return refuse(socket, 'room-not-found');
    this.#closeOldest(({ role }) => role === 'leader');
    attach(socket, { role: 'leader', since: Date.now() });
    send(socket, JSON.stringify({ type: 'room', pin: room.pin, name: room.name, endsAt: new Date(room.ends_at).toISOString(), song: this.#currentSong(), locked: this.#locked() }));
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
    if (socket.readyState !== WebSocket.OPEN || socket.deserializeAttachment()?.role !== 'new') return;
    // The member may have been let in again under a new id meanwhile: ask the table again;
    // the right and the current song may have changed too.
    const now = valid && this.#room() ? this.sql.exec('SELECT can_switch FROM members WHERE id = ?', memberId).toArray()[0] : undefined;
    if (!now) return refuse(socket, 'room-not-found');
    this.#closeOldest((who) => who.role === 'member' && who.memberId === memberId);
    attach(socket, { role: 'member', memberId, since: Date.now() });
    send(socket, JSON.stringify({ type: 'welcome', memberId, nickname: row.nickname, name: room.name, canSwitch: now.can_switch === 1, song: this.#currentSong() }));
    this.#sendPeople();
  }

  /**
   * `approve`: the leader lets a waiting device in, with the right to switch when
   * `canSwitch` is true. A request that is gone (its socket closed) is ignored; the
   * leader's list shows it gone. The device gets its `welcome`, then the setlist. In a
   * room with LIMITS.membersPerRoom members the request is sent away with `room-full`,
   * and the leader gets the same error.
   * @param {WebSocket} leader
   * @param {{ requestId?: unknown, canSwitch?: unknown }} message
   * @param {{ name: string }} room
   */
  async #approve(leader, { requestId, canSwitch = false }, room) {
    if (typeof canSwitch !== 'boolean') return send(leader, errorMessage('bad-request'));
    // The secret's hash first: nothing else runs between finding the request and keeping
    // the member, so no other message changes the request meanwhile.
    const secret = randomSecret();
    const secretHash = await sha256Hex(secret);
    if (!this.#room()) return;
    const request = this.#waiting(requestId);
    if (!request) return this.#sendPeople();
    const { socket, who } = request;
    if (this.#memberCount() >= LIMITS.membersPerRoom) {
      this.#countRefusal('refused_room_full');
      refuse(socket, 'room-full');
      send(leader, errorMessage('room-full'));
      return this.#sendPeople(socket);
    }
    const memberId = crypto.randomUUID();
    const kept = this.sql.exec(
      'INSERT INTO members (id, nickname, nickname_key, secret_hash, joined_at, can_switch) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id',
      memberId, who.nickname, nicknameKey(who.nickname), secretHash, Date.now(), canSwitch ? 1 : 0,
    ).toArray().length === 1;
    if (!kept) {
      refuse(socket, 'nickname-taken');
      return this.#sendPeople(socket);
    }
    this.#tally('members_joined');
    attach(socket, { role: 'member', memberId, since: Date.now() });
    send(socket, JSON.stringify({ type: 'welcome', memberId, secret, nickname: who.nickname, name: room.name, canSwitch, song: this.#currentSong() }));
    this.#sendSetlist(socket);
    this.#sendPeople();
  }

  /**
   * `can-switch`: the leader gives a member the right to switch songs or takes it. The
   * member's devices learn it (`right`), the leader's list shows it. A member the room
   * does not know (e.g. one that left) is ignored; the leader's list shows who is in.
   * @param {WebSocket} leader
   * @param {{ memberId?: unknown, canSwitch?: unknown }} message
   */
  #setRight(leader, { memberId, canSwitch }) {
    if (typeof memberId !== 'string' || typeof canSwitch !== 'boolean') return send(leader, errorMessage('bad-request'));
    const changed = this.sql.exec('UPDATE members SET can_switch = ? WHERE id = ? RETURNING id', canSwitch ? 1 : 0, memberId).toArray().length === 1;
    if (changed) {
      const right = JSON.stringify({ type: 'right', canSwitch });
      for (const { socket, who } of this.#open()) {
        if (who.role === 'member' && who.memberId === memberId) send(socket, right);
      }
    }
    this.#sendPeople();
  }

  /**
   * `switch`: the leader or a member with the right moves the room to a song, a position
   * in its setlist from 0; everyone in learns it, the sender too.
   * @param {WebSocket} socket
   * @param {{ song?: unknown }} message
   * @param {{ role: string, memberId?: string }} who
   * @param {RoomRow} room
   */
  #switch(socket, { song }, who, room) {
    if (!Number.isInteger(song) || song < 0 || song >= room.song_count) return send(socket, errorMessage('bad-request'));
    if (who.role === 'member' && !this.#canSwitch(who.memberId)) return send(socket, errorMessage('not-allowed'));
    // One write: the current song and the count of the statistics.
    this.sql.exec('UPDATE room SET current_song = ?, songs_switched = songs_switched + 1', song);
    const moved = JSON.stringify({ type: 'song', song });
    for (const { socket: each, who: their } of this.#open()) {
      if (their.role === 'leader' || their.role === 'member') send(each, moved);
    }
  }

  /**
   * `lock`: the leader locks the room (`locked` true) or opens it again. Locking sends
   * every waiting request away; the leader's devices learn the room's state.
   * @param {WebSocket} leader
   * @param {{ locked?: unknown }} message
   */
  #lock(leader, { locked }) {
    if (typeof locked !== 'boolean') return send(leader, errorMessage('bad-request'));
    this.sql.exec('UPDATE room SET locked = ?', locked ? 1 : 0);
    const state = JSON.stringify({ type: 'locked', locked });
    const open = this.#open();
    for (const { socket, who } of open) {
      if (who.role === 'leader') send(socket, state);
      else if (locked && who.role === 'waiting') refuse(socket, 'room-locked');
    }
    this.#sendPeople();
  }

  /**
   * `remove`: the leader removes a member from the room. A member the room does not know
   * (e.g. one that left) is ignored; the leader's list shows who is in.
   * @param {WebSocket} leader
   * @param {{ memberId?: unknown }} message
   */
  #remove(leader, { memberId }) {
    if (typeof memberId !== 'string') return send(leader, errorMessage('bad-request'));
    this.#dropMember(memberId, (socket) => refuse(socket, 'removed'));
  }

  /**
   * `leave`: a member leaves the room on its own.
   * @param {string} memberId
   */
  #leave(memberId) {
    this.#dropMember(memberId, (socket) => socket.close(1000, 'left'));
  }

  /**
   * Deletes a member, so its id and secret no longer let it back and its nickname is
   * free, closes its open sockets with `close` and tells everyone in who is in.
   * @param {string} memberId
   * @param {(socket: WebSocket) => void} close
   */
  #dropMember(memberId, close) {
    this.sql.exec('DELETE FROM members WHERE id = ?', memberId);
    const gone = this.#open().filter(({ who }) => who.role === 'member' && who.memberId === memberId);
    for (const { socket } of gone) close(socket);
    // A closed socket is no longer open, so the list leaves it out.
    this.#sendPeople();
  }

  /**
   * Adds one to a count of the statistics in the room's row (T-211).
   * @param {'members_joined' | RefusalColumn} column
   * @param {number} [count]
   */
  #tally(column, count = 1) {
    this.sql.exec(`UPDATE room SET ${column} = ${column} + ?`, count);
  }

  /**
   * Counts a refusal: written at once, but at most once a minute (see the head of this file).
   * @param {RefusalColumn} column
   */
  #countRefusal(column) {
    const refusal = this.refusals[column] ??= { waiting: 0, writtenAt: -Infinity };
    refusal.waiting += 1;
    const now = Date.now();
    if (now - refusal.writtenAt < MINUTE) return;
    this.#tally(column, refusal.waiting);
    this.refusals[column] = { waiting: 0, writtenAt: now };
  }

  /** How many members the room has, online or not. */
  #memberCount() {
    return Number(this.sql.exec('SELECT COUNT(*) AS count FROM members').one().count);
  }

  /** Whether the leader has locked the room. */
  #locked() {
    return this.sql.exec('SELECT locked FROM room').one().locked === 1;
  }

  /**
   * Whether a member has the right to switch songs, as the table says now.
   * @param {string | undefined} memberId
   * @returns {boolean}
   */
  #canSwitch(memberId) {
    return this.sql.exec('SELECT 1 FROM members WHERE id = ? AND can_switch = 1', memberId ?? '').toArray().length === 1;
  }

  /** The current song: its position in the setlist from 0. */
  #currentSong() {
    return /** @type {number} */ (this.sql.exec('SELECT current_song FROM room').one().current_song);
  }

  /**
   * Sends the room's setlist, gzip bytes as the room keeps them, in one binary message.
   * @param {WebSocket} socket
   */
  #sendSetlist(socket) {
    const { setlist_gz: bytes } = this.sql.exec('SELECT setlist_gz FROM room').one();
    send(socket, /** @type {ArrayBuffer} */ (bytes));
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
   * The oldest open sockets of a kind that are over a limit.
   * @param {number} limit
   * @param {(who: any) => boolean} ofKind
   * @returns {WebSocket[]}
   */
  #oldestOver(limit, ofKind) {
    // A socket accepted before this rule was deployed has no `since`: the oldest.
    const sockets = this.#open().filter(({ who }) => ofKind(who)).sort((a, b) => (a.who.since ?? 0) - (b.who.since ?? 0));
    return sockets.slice(0, Math.max(0, sockets.length - limit)).map(({ socket }) => socket);
  }

  /**
   * Makes place for one more socket of a person (the leader or a member).
   * @param {(who: any) => boolean} ofPerson
   */
  #closeOldest(ofPerson) {
    for (const socket of this.#oldestOver(LIMITS.socketsPerPerson - 1, ofPerson)) socket.close(1000, REPLACED);
  }

  /**
   * Tells everyone in who is in: the leader gets the waiting requests (in the order they
   * came) and the members with their ids and their right to switch; a member gets the
   * members' nicknames. Both learn who is online, the leader included.
   * @param {WebSocket} [closing] a socket whose close is handled: it counts as gone
   */
  #sendPeople(closing) {
    const open = this.#open(closing);
    const online = new Set(open.filter(({ who }) => who.role === 'member').map(({ who }) => who.memberId));
    const leaderOnline = open.some(({ who }) => who.role === 'leader');
    const members = this.sql.exec('SELECT id, nickname, can_switch FROM members ORDER BY joined_at, id').toArray()
      .map((row) => ({ id: row.id, nickname: row.nickname, online: online.has(row.id), canSwitch: row.can_switch === 1 }));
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
   * @param {{ pin: string, name: string, keyLabel: string, createdAt: number, endsAt: number, leaderTokenHash: string, setlist: Uint8Array, songCount: number }} room
   */
  async open({ pin, name, keyLabel, createdAt, endsAt, leaderTokenHash, setlist, songCount }) {
    if (typeof leaderTokenHash !== 'string' || !HASH_PATTERN.test(leaderTokenHash)) throw new TypeError('A leader token hash is 64 hex digits.');
    if (!(setlist instanceof Uint8Array)) throw new TypeError('The setlist is gzip bytes.');
    if (!Number.isInteger(songCount) || songCount < 1 || songCount > LIMITS.songsPerSetlist) throw new TypeError('A room has 1–50 songs.');
    this.sql.exec(
      'INSERT INTO room (id, pin, name, key_label, created_at, ends_at, leader_token_hash, setlist_gz, song_count) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)',
      pin, name, keyLabel, createdAt, endsAt, leaderTokenHash, setlist, songCount,
    );
    await this.ctx.storage.setAlarm(endsAt);
  }

  /** Closes every open socket: the room ended. A closing one is still listed (Prototype findings). */
  #closeAll() {
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState === WebSocket.OPEN) socket.close(1000, 'room-ended');
    }
  }

  /** The alarm at `ends_at`: the room's time is over. */
  async alarm() {
    await this.end();
  }

  /**
   * Ends the room: closes every socket, frees the PIN in the Lobby and reports the
   * room's counts to its statistics (one call), then deletes all the room's storage (the
   * setlist, the name, the token's hash, the counts, the alarm). Ending a room that has
   * ended, or never opened, only deletes what is left.
   */
  async end() {
    const room = this.#room();
    this.#closeAll();
    if (room) {
      const row = this.sql.exec('SELECT key_label, created_at, members_joined, songs_switched, refused_room_full, refused_messages FROM room').one();
      const report = {
        keyLabel: /** @type {string} */ (row.key_label),
        createdAt: Number(row.created_at),
        membersJoined: Number(row.members_joined),
        songsSwitched: Number(row.songs_switched),
        refusedRoomFull: Number(row.refused_room_full) + (this.refusals.refused_room_full?.waiting ?? 0),
        refusedMessages: Number(row.refused_messages) + (this.refusals.refused_messages?.waiting ?? 0),
      };
      // If deleteAll() below fails, the alarm retries end() and the room reports again:
      // rare, and the statistics bear a room counted twice.
      try {
        await this.env.LOBBY.getByName(LOBBY_NAME).endRoom(room.pin, this.ctx.id.toString(), report);
      } catch (failure) {
        console.error('A room that ended could not free its PIN or report its counts; the Lobby drops it by its time:', failure);
      }
    }
    // A socket that came while the Lobby was asked is closed too; once deleteAll() has
    // started, a new one waits for it and then finds no room (fetch).
    this.#closeAll();
    // deleteAll() deletes the alarm too (at our compatibility date), so a room ended early
    // never wakes at its old time; if it throws, the alarm stays and the runtime retries.
    await this.ctx.storage.deleteAll();
  }
}

/** @typedef {'refused_room_full' | 'refused_messages'} RefusalColumn the counts of refusals in the room's row */

/**
 * The room's row as `#room()` reads it.
 * @typedef {{ pin: string, name: string, ends_at: number, leader_token_hash: string, song_count: number, current_song: number, locked: number }} RoomRow
 */

/**
 * Gives a socket its role (its attachment), keeping the count of its messages.
 * @param {WebSocket} socket
 * @param {object} who the new attachment, without `rate`
 */
function attach(socket, who) {
  const rate = socket.deserializeAttachment()?.rate;
  socket.serializeAttachment(rate ? { ...who, rate } : who);
}

/**
 * Counts a message of a socket in its window (the attachment's `rate`) and keeps the count.
 * @param {WebSocket} socket
 * @param {{ rate?: { start: number, count: number } }} who the socket's attachment
 * @param {number} now milliseconds
 * @returns {boolean} false when the socket sent more than LIMITS.messagesPerMember in its window
 */
function countMessage(socket, who, now) {
  const window = LIMITS.messagesWindowSeconds * 1000;
  const rate = who.rate && now - who.rate.start < window ? { start: who.rate.start, count: who.rate.count + 1 } : { start: now, count: 1 };
  socket.serializeAttachment({ ...who, rate });
  return rate.count <= LIMITS.messagesPerMember;
}

/**
 * Sends a message to a socket: a text, or bytes as a binary message.
 * @param {WebSocket} socket
 * @param {string | ArrayBuffer} text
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
