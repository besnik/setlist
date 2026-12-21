// The Lobby (live-room.md, *Start a room* and *Lifetime*; ADR P-0016): the one Durable
// Object that knows the live rooms. Today it gives each new room a unique PIN of
// 4 digits and frees it again; band keys, the per-key and global counts, the daily
// statistics and the hourly check come with T-204, T-206 and T-211.
//
// There is one Lobby, named `lobby` (so Data Studio opens it by that name): the Worker
// reaches it with `env.LOBBY.getByName('lobby')` (from T-205, which keeps the name in a
// module without the runtime's imports) and calls its methods over RPC. A Durable Object
// runs one call at a time and its SQLite storage is in the same thread, so a PIN is
// taken atomically: two rooms can never get the same one.
//
// Table `rooms` — one row per live room, deleted when the room ends:
//   pin        TEXT, the primary key: 4 digits, 1000–9999 (pin.js)
//   room_id    TEXT: the id of the room's Durable Object (its `ctx.id.toString()`)
//   created_at INTEGER: milliseconds since 1970 (UTC)
//   ends_at    INTEGER: created_at + LIMITS.roomLifetimeHours; from then on the PIN is free

import { DurableObject } from 'cloudflare:workers';
import { LIMITS } from './limits.js';
import { PIN_PATTERN, randomPin } from './pin.js';

/** How many random PINs `claimPin` tries before it gives up (only when nearly all are taken). */
const PIN_TRIES = 20;

const HOUR = 60 * 60 * 1000;

export class Lobby extends DurableObject {
  /**
   * Runs on every wake of the object, so it stays cheap: only the table, if missing.
   * @param {DurableObjectState} ctx
   * @param {object} env
   */
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS rooms (
      pin TEXT PRIMARY KEY,
      room_id TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      ends_at INTEGER NOT NULL
    )`);
  }

  /**
   * Gives a new room a PIN that no live room has. A PIN whose room is past its time
   * is free again, even before the room unregisters. A room claims once: a second
   * claim of the same room id throws (the column is unique).
   * @param {string} roomId the id of the room's Durable Object
   * @param {number} [now] the time of creation, milliseconds (tests pass their own)
   * @returns {{ pin: string, createdAt: number, endsAt: number } | null} null when no
   *   free PIN was found (the caller answers `busy`; the global cap of live rooms keeps
   *   this from happening)
   */
  claimPin(roomId, now = Date.now()) {
    if (typeof roomId !== 'string' || roomId === '') throw new TypeError('A room id is required.');
    this.sql.exec('DELETE FROM rooms WHERE ends_at <= ?', now);
    const endsAt = now + LIMITS.roomLifetimeHours * HOUR;
    for (let tries = 0; tries < PIN_TRIES; tries += 1) {
      const pin = randomPin();
      const taken = this.sql.exec('INSERT INTO rooms (pin, room_id, created_at, ends_at) VALUES (?, ?, ?, ?) ON CONFLICT(pin) DO NOTHING RETURNING pin', pin, roomId, now, endsAt).toArray();
      if (taken.length === 1) return { pin, createdAt: now, endsAt };
    }
    return null;
  }

  /**
   * Frees the PIN of a room that ended. Only the room that holds the PIN frees it, so
   * a late call of an old room never frees the PIN of a newer room.
   * @param {string} pin
   * @param {string} roomId
   * @returns {boolean} true when the PIN was freed, false when the room held no such PIN
   */
  freePin(pin, roomId) {
    if (typeof pin !== 'string' || !PIN_PATTERN.test(pin)) return false;
    return this.sql.exec('DELETE FROM rooms WHERE pin = ? AND room_id = ? RETURNING pin', pin, roomId).toArray().length === 1;
  }
}
