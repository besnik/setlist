// The Lobby (live-room.md, *Band access key*, *Start a room*, *Limits* and *Lifetime*;
// ADR P-0016): the one Durable Object that knows the live rooms. It opens a room only
// for a valid band access key and within the limits per key and of the whole service,
// gives the room a unique PIN of 4 digits, finds the room by its PIN for whoever
// connects to it (T-207) and frees the PIN again. Creating, listing and
// revoking keys (T-213) and the rest of the daily statistics (T-211) come later.
//
// The hourly check (T-206): a room frees its own PIN when it ends (room.js), but if that
// fails, its entry would stay. The Lobby's alarm runs every hour while any room is live
// and drops the entries past their `ends_at`; with no live room the Lobby sets no alarm,
// so an idle service costs no calls. `openRoom` starts the alarm when it is not set.
//
// The tries of each address (T-210): the Worker passes the caller's address
// (address.js) with each try to create a room and each PIN; the Lobby refuses an address
// that used up its tries (`too-many-tries`) before it checks the key or the PIN, so a
// limit of guessing cannot be passed by a lucky guess. The counts live only in the
// Lobby's memory, never in a table (address-tries.js).
//
// There is one Lobby, named `lobby` (so Data Studio opens it by that name): the Worker
// reaches it with `env.LOBBY.getByName(LOBBY_NAME)` (create-room.js, a module without the
// runtime's imports) and calls its methods over RPC. A Durable Object
// runs one call at a time and its SQLite storage is in the same thread, so `openRoom`
// checks the limits and takes a PIN atomically: two rooms can never get the same PIN or
// slip past a limit together.
//
// Table `keys` — one row per band access key; never deleted, so the statistics keep the label:
//   hash       TEXT, the primary key: SHA-256 of the key, 64 hex digits (band-key.js);
//              the key itself is never stored
//   label      TEXT, unique: a label without personal data, e.g. `K-008`
//   created_at INTEGER: milliseconds since 1970 (UTC)
//   revoked_at INTEGER: when the key was revoked (T-213), NULL while it is valid
//
// Table `rooms` — one row per live room, deleted when the room ends:
//   pin        TEXT, the primary key: 4 digits, 1000–9999 (pin.js)
//   room_id    TEXT: the id of the room's Durable Object (room.js; its `ctx.id.toString()`),
//              by which Data Studio opens the room
//   key_label  TEXT: the label of the key that created the room
//   created_at INTEGER: milliseconds since 1970 (UTC)
//   ends_at    INTEGER: created_at + LIMITS.roomLifetimeHours; from then on the PIN is free
//
// Table `daily_stats` — counts per day and key, kept LIMITS.statsDays days (T-211 adds columns):
//   day           TEXT: the day in UTC, `YYYY-MM-DD` (Cloudflare's free limits start
//                 again at 00:00 UTC too)
//   key_label     TEXT: the label of the key
//   rooms_created INTEGER: rooms the key created that day
//   the primary key is (day, key_label)

import { DurableObject } from 'cloudflare:workers';
import { AddressTries } from './address-tries.js';
import { LIMITS } from './limits.js';
import { PIN_PATTERN, randomPin } from './pin.js';

/** How many random PINs a room tries before it gives up (only when nearly all are taken). */
const PIN_TRIES = 20;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const HASH_PATTERN = /^[0-9a-f]{64}$/;
const LABEL_PATTERN = /^K-\d{3,6}$/;

/**
 * The day of a moment in UTC.
 * @param {number} time milliseconds since 1970
 * @returns {string} `YYYY-MM-DD`
 */
const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

export class Lobby extends DurableObject {
  /**
   * Runs on every wake of the object, so it stays cheap: only the tables, if missing.
   * @param {DurableObjectState} ctx
   * @param {object} env
   */
  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    /** The tries of each address, in memory only (address-tries.js). */
    this.tries = new AddressTries();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS keys (
      hash TEXT PRIMARY KEY,
      label TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      revoked_at INTEGER
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS rooms (
      pin TEXT PRIMARY KEY,
      room_id TEXT NOT NULL UNIQUE,
      key_label TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      ends_at INTEGER NOT NULL
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS daily_stats (
      day TEXT NOT NULL,
      key_label TEXT NOT NULL,
      rooms_created INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, key_label)
    )`);
  }

  /**
   * Stores a new band access key: its hash and label only. Creating the key itself and
   * showing it once is the admin API's job (T-213).
   * @param {string} hash SHA-256 of the key, 64 hex digits (`hashKey` of band-key.js)
   * @param {string} label a label without personal data, e.g. `K-008`
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {boolean} true when stored; false when the hash or the label is taken
   */
  addKey(hash, label, now = Date.now()) {
    if (typeof hash !== 'string' || !HASH_PATTERN.test(hash)) throw new TypeError('A key hash is 64 hex digits.');
    if (typeof label !== 'string' || !LABEL_PATTERN.test(label)) throw new TypeError('A key label looks like K-008.');
    return this.sql.exec('INSERT INTO keys (hash, label, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING hash', hash, label, now).toArray().length === 1;
  }

  /**
   * The first check of a try to create a room, before the Worker reads its upload: the
   * address within its tries, then the key valid (known and not revoked), so an unknown
   * key costs no unpacking or checking. Each call counts a try of the address; a key not
   * valid counts as a wrong key too (live-room.md, *Security*). `openRoom` checks the key
   * again, as one step with the limits.
   * @param {string | null} keyHash the hash of the key (`hashKey`)
   * @param {string} address the caller's address (`addressOf` of address.js)
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {'ok' | 'too-many-tries' | 'key-invalid'}
   */
  checkCreate(keyHash, address, now = Date.now()) {
    if (typeof address !== 'string' || address === '') throw new TypeError('An address is required.');
    if (this.tries.over('create', address, now) || this.tries.over('key', address, now)) return 'too-many-tries';
    this.tries.count('create', address, now);
    const valid = typeof keyHash === 'string'
      && this.sql.exec('SELECT 1 FROM keys WHERE hash = ? AND revoked_at IS NULL', keyHash).toArray().length === 1;
    if (valid) return 'ok';
    this.tries.count('key', address, now);
    return 'key-invalid';
  }

  /**
   * Opens a new room: checks the key and the limits, then gives the room a PIN that no
   * live room has. The checks go in this order, so a wrong key learns nothing about the
   * service: the key (`key-invalid`), the live rooms and the rooms of today of the whole
   * service (`busy`), the key's live rooms (`key-rooms-limit`), the key's rooms of today
   * (`key-daily-limit`). A room past its time no longer counts and its PIN is free again,
   * even before the room unregisters. A room opens once: a second call with the same
   * room id throws (the column is unique).
   * @param {string | null} keyHash the hash of the band access key (`hashKey`); null
   *   when the app sent no key or no valid one
   * @param {string} roomId the id of the room's Durable Object
   * @param {number} [now] the time of creation, milliseconds (tests pass their own)
   * @returns {Promise<{ pin: string, keyLabel: string, createdAt: number, endsAt: number } | { refused: 'key-invalid' | 'busy' | 'key-rooms-limit' | 'key-daily-limit' }>}
   */
  async openRoom(keyHash, roomId, now = Date.now()) {
    if (typeof roomId !== 'string' || roomId === '') throw new TypeError('A room id is required.');
    const key = typeof keyHash === 'string'
      ? this.sql.exec('SELECT label FROM keys WHERE hash = ? AND revoked_at IS NULL', keyHash).toArray()[0]
      : undefined;
    if (!key) return { refused: 'key-invalid' };
    const label = /** @type {string} */ (key.label);

    const day = dayOf(now);
    this.#dropEndedRooms(now);
    this.sql.exec('DELETE FROM daily_stats WHERE day < ?', dayOf(now - (LIMITS.statsDays - 1) * DAY));

    const one = (query, ...values) => Number(this.sql.exec(query, ...values).one().count);
    if (one('SELECT COUNT(*) AS count FROM rooms') >= LIMITS.liveRoomsTotal) return { refused: 'busy' };
    if (one('SELECT COALESCE(SUM(rooms_created), 0) AS count FROM daily_stats WHERE day = ?', day) >= LIMITS.roomsPerDayTotal) return { refused: 'busy' };
    if (one('SELECT COUNT(*) AS count FROM rooms WHERE key_label = ?', label) >= LIMITS.liveRoomsPerKey) return { refused: 'key-rooms-limit' };
    if (one('SELECT COALESCE(SUM(rooms_created), 0) AS count FROM daily_stats WHERE day = ? AND key_label = ?', day, label) >= LIMITS.roomsPerKeyPerDay) return { refused: 'key-daily-limit' };

    const endsAt = now + LIMITS.roomLifetimeHours * HOUR;
    for (let tries = 0; tries < PIN_TRIES; tries += 1) {
      const pin = randomPin();
      const opened = this.storage.transactionSync(() => {
        const taken = this.sql.exec('INSERT INTO rooms (pin, room_id, key_label, created_at, ends_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(pin) DO NOTHING RETURNING pin', pin, roomId, label, now, endsAt).toArray();
        if (taken.length !== 1) return false;
        this.sql.exec(`INSERT INTO daily_stats (day, key_label, rooms_created) VALUES (?, ?, 1)
          ON CONFLICT (day, key_label) DO UPDATE SET rooms_created = rooms_created + 1`, day, label);
        return true;
      });
      if (opened) {
        if ((await this.storage.getAlarm()) === null) await this.storage.setAlarm(Date.now() + LIMITS.lobbyCheckMinutes * MINUTE);
        return { pin, keyLabel: label, createdAt: now, endsAt };
      }
    }
    // No free PIN found: the global cap of live rooms keeps this from happening.
    return { refused: 'busy' };
  }

  /**
   * The live room with a PIN, for a socket that connects to it (join-room.js). A room
   * past its time is no longer live, even before it unregisters. An address that sent
   * too many PINs of no live room is refused before the PIN is looked up; a PIN of a live
   * room is never counted, so a whole band on one Wi-Fi joins and comes back freely.
   * @param {string} pin
   * @param {string} address the caller's address (`addressOf` of address.js)
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {{ roomId: string } | { refused: 'too-many-tries' | 'room-not-found' }}
   *   `roomId` is the id of the room's Durable Object
   */
  findRoom(pin, address, now = Date.now()) {
    if (typeof address !== 'string' || address === '') throw new TypeError('An address is required.');
    if (this.tries.over('pin', address, now)) return { refused: 'too-many-tries' };
    const room = typeof pin === 'string' && PIN_PATTERN.test(pin)
      ? this.sql.exec('SELECT room_id FROM rooms WHERE pin = ? AND ends_at > ?', pin, now).toArray()[0]
      : undefined;
    if (room) return { roomId: /** @type {string} */ (room.room_id) };
    this.tries.count('pin', address, now);
    return { refused: 'room-not-found' };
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

  /**
   * Drops the entries of rooms past their time, so their PINs are free and they no longer
   * count. `openRoom` and the hourly check call it.
   * @param {number} now milliseconds
   * @returns {number} how many entries were dropped
   */
  #dropEndedRooms(now) {
    return this.sql.exec('DELETE FROM rooms WHERE ends_at <= ? RETURNING pin', now).toArray().length;
  }

  /** The alarm: the hourly check. */
  async alarm() {
    await this.checkRooms();
  }

  /**
   * The hourly check: drops the rooms past their time and checks again in an hour while
   * any room is live. The alarm runs it; the runtime keeps `alarm` from RPC, so tests call
   * this.
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {Promise<number>} how many rooms were dropped
   */
  async checkRooms(now = Date.now()) {
    const dropped = this.#dropEndedRooms(now);
    if (dropped > 0) console.log(`The Lobby's hourly check dropped ${dropped} room(s) that did not unregister.`);
    const live = Number(this.sql.exec('SELECT COUNT(*) AS count FROM rooms').one().count);
    if (live > 0) await this.storage.setAlarm(Date.now() + LIMITS.lobbyCheckMinutes * MINUTE);
    else await this.storage.deleteAlarm();
    return dropped;
  }

  /**
   * When the Lobby checks its rooms next (the admin's list of live rooms, T-214, and tests).
   * @returns {Promise<number | null>} milliseconds, or null while no check is set
   */
  nextCheckAt() {
    return this.storage.getAlarm();
  }
}
