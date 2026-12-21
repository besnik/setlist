// A live room (live-room.md, *Start a room* and *Lifetime*; ADR P-0016): one Durable
// Object per room, created for each *Create room* with a new unique id (its id is the
// `room_id` of the Lobby's table `rooms`, by which Data Studio opens it). It keeps the
// room's fixed setlist and the hash of the leader token in its own SQLite storage.
// Members, WebSockets and the current song (T-207, T-208) come later; a column they add
// reaches a room that lives through their deploy with ALTER TABLE.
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

import { DurableObject } from 'cloudflare:workers';
import { LOBBY_NAME } from './create-room.js';

const HASH_PATTERN = /^[0-9a-f]{64}$/;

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
    // deleteAll() deletes the alarm too at our compatibility date; deleting it first says so
    // in the code and keeps a room ended early from waking at its old time.
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
}
