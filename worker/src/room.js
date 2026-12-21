// A live room (live-room.md, *Start a room* and *Lifetime*; ADR P-0016): one Durable
// Object per room, created for each *Create room* with a new unique id (its id is the
// `room_id` of the Lobby's table `rooms`, by which Data Studio opens it). It keeps the
// room's fixed setlist and the hash of the leader token in its own SQLite storage.
// Members, WebSockets and the current song (T-207, T-208) and the alarm after
// LIMITS.roomLifetimeHours that deletes everything (T-206) come later; a column they add
// reaches a room that lives through their deploy with ALTER TABLE.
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
   * Opens the room with what the Worker checked and the Lobby gave. A room opens once:
   * a second call throws (the row exists), so nothing can replace its setlist or token.
   * @param {{ pin: string, name: string, keyLabel: string, createdAt: number, endsAt: number, leaderTokenHash: string, setlist: Uint8Array }} room
   */
  open({ pin, name, keyLabel, createdAt, endsAt, leaderTokenHash, setlist }) {
    if (typeof leaderTokenHash !== 'string' || !HASH_PATTERN.test(leaderTokenHash)) throw new TypeError('A leader token hash is 64 hex digits.');
    if (!(setlist instanceof Uint8Array)) throw new TypeError('The setlist is gzip bytes.');
    this.sql.exec(
      'INSERT INTO room (id, pin, name, key_label, created_at, ends_at, leader_token_hash, setlist_gz) VALUES (1, ?, ?, ?, ?, ?, ?, ?)',
      pin, name, keyLabel, createdAt, endsAt, leaderTokenHash, setlist,
    );
  }
}
