// The Lobby (live-room.md, *Band access key*, *Start a room*, *Limits* and *Lifetime*;
// ADR P-0016): the one Durable Object that knows the live rooms. It opens a room only
// for a valid band access key and within the limits per key and of the whole service,
// gives the room a unique PIN of 4 digits, finds the room by its PIN for whoever
// connects to it (T-207) and frees the PIN again. For the admin API (T-213) it stores a
// new key under the next label, lists the keys with their use and revokes a key: a
// revoked key creates no room, and its live rooms lose their entries at once, so nobody
// can join them; the admin area then ends each of them (admin-room.js). It also lists the
// live rooms, from which the admin closes one (T-214), and reads the daily statistics
// (T-215). A key may have a last day (T-300): after it the key creates no room, but its
// live rooms go on; the admin moves the day or removes it (`setValidUntil`).
//
// The daily statistics (T-211; live-room.md, *Privacy*): counts only, per day in UTC and
// key label, never a room name, nickname, setlist or address. The Lobby counts what it
// sees itself at once: rooms created and the refusals it makes (the caps, the key's
// limits, the tries of an address, a key not valid) and, for the Worker, an upload too
// big (`refuseUpload`). A room counts its own (members let in, songs switched, refusals
// for a full room or a flood of messages) in its own row and reports them once, when it
// ends (`endRoom`), on the day it was created: so one day's row tells what the rooms
// started that day did. A room that never reports (the hourly check drops it) is not
// counted as ended, so `rooms_created` minus `rooms_ended` shows rooms that failed.
// Refusals before any key is known (the tries of an address, a key not valid) go to the
// label NO_KEY. A flood of them from a script must not use up Cloudflare's free rows
// written of a day, so they are written at most once a minute: the Lobby keeps them in
// memory and writes them with the first such refusal of a new minute, or with any other
// write of the statistics. A flood that stops may lose its last minute's counts when the
// Lobby goes idle (as the tries of address-tries.js), which statistics can bear.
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
// The tables below are also in the server reference docs/product/live-room-server.md
// (*Data model*): a change of a table updates it in the same PR, and a unit test
// (tests/worker/unit/server-reference.test.js) checks that it names every column.
//
// Table `keys` — one row per band access key; never deleted, so the statistics keep the label:
//   hash       TEXT, the primary key: SHA-256 of the key, 64 hex digits (band-key.js);
//              the key itself is never stored
//   label      TEXT, unique: a label without personal data, e.g. `K-008`
//   created_at INTEGER: milliseconds since 1970 (UTC)
//   revoked_at INTEGER: when the key was revoked (T-213), NULL while it is not revoked
//   valid_until TEXT: the last day (UTC) the key creates rooms, `YYYY-MM-DD` (T-300), NULL
//              for a key without an end
//
// Table `rooms` — one row per live room, deleted when the room ends:
//   pin        TEXT, the primary key: 4 digits, 1000–9999 (pin.js)
//   room_id    TEXT: the id of the room's Durable Object (room.js; its `ctx.id.toString()`),
//              by which Data Studio opens the room
//   key_label  TEXT: the label of the key that created the room
//   name       TEXT: the room name, for the admin's list of live rooms (T-214); never in
//              the statistics, which outlive the room
//   created_at INTEGER: milliseconds since 1970 (UTC)
//   ends_at    INTEGER: created_at + LIMITS.roomLifetimeHours; from then on the PIN is free
//
// Table `daily_stats` — counts per day and key, kept LIMITS.statsDays days (T-204, T-211):
//   day                 TEXT: the day in UTC, `YYYY-MM-DD` (Cloudflare's free limits start
//                       again at 00:00 UTC too)
//   key_label           TEXT: the label of the key, or NO_KEY (`-`) for refusals before
//                       any key is known
//   rooms_created       INTEGER: rooms the key created that day
//   rooms_ended         INTEGER: rooms created that day that ended and reported (their
//                       time, *End room*, the admin)
//   members_joined      INTEGER: members the leader let in, in rooms created that day
//   songs_switched      INTEGER: songs switched, in rooms created that day
//   refused_busy        INTEGER: rooms refused for the caps of the whole service (`busy`)
//   refused_key_rooms   INTEGER: rooms refused for the key's live rooms (`key-rooms-limit`)
//   refused_key_daily   INTEGER: rooms refused for the key's rooms of the day (`key-daily-limit`)
//   refused_too_big     INTEGER: uploads refused as too big (songs or bytes, `too-big`)
//   refused_room_full   INTEGER: sockets and requests refused as full (`room-full`), in
//                       rooms created that day
//   refused_messages    INTEGER: sockets closed for a message too big or too many
//                       messages, in rooms created that day
//   refused_tries       INTEGER: tries refused for the limits of an address
//                       (`too-many-tries`; label NO_KEY)
//   refused_key_invalid INTEGER: tries with a key not valid or revoked (label NO_KEY)
//   refused_key_expired INTEGER: tries with a key past its last day (`key-expired`)
//   the primary key is (day, key_label); every count starts at 0

import { DurableObject } from 'cloudflare:workers';
import { AddressTries } from './address-tries.js';
import { LABEL_PATTERN } from './band-key.js';
import { LIMITS } from './limits.js';
import { PIN_PATTERN, randomPin } from './pin.js';

/** How many random PINs a room tries before it gives up (only when nearly all are taken). */
const PIN_TRIES = 20;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const HASH_PATTERN = /^[0-9a-f]{64}$/;

/** The label of the statistics for refusals before any key is known; no key's label looks like it. */
const NO_KEY = '-';

/**
 * The counts of the table `daily_stats`, in its order. A Lobby made before a column
 * existed gets it in its constructor (ALTER TABLE), so a new count never loses a table.
 */
const STAT_COLUMNS = Object.freeze([
  'rooms_created', 'rooms_ended', 'members_joined', 'songs_switched',
  'refused_busy', 'refused_key_rooms', 'refused_key_daily', 'refused_too_big',
  'refused_room_full', 'refused_messages', 'refused_tries', 'refused_key_invalid',
  'refused_key_expired',
]);

/** The column of each refusal the Lobby counts itself. */
const REFUSAL_COLUMNS = Object.freeze({
  busy: 'refused_busy',
  'key-rooms-limit': 'refused_key_rooms',
  'key-daily-limit': 'refused_key_daily',
  'too-big': 'refused_too_big',
  'too-many-tries': 'refused_tries',
  'key-invalid': 'refused_key_invalid',
  'key-expired': 'refused_key_expired',
});

/** What a room reports when it ends (`endRoom`), its count → the column. */
const REPORT_COLUMNS = Object.freeze({
  membersJoined: 'members_joined',
  songsSwitched: 'songs_switched',
  refusedRoomFull: 'refused_room_full',
  refusedMessages: 'refused_messages',
});

/**
 * The day of a moment in UTC.
 * @param {number} time milliseconds since 1970
 * @returns {string} `YYYY-MM-DD`
 */
const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

/** The name of a count in the admin API: `rooms_created` → `roomsCreated`. */
const countName = (column) => column.replace(/_(\w)/g, (_, letter) => letter.toUpperCase());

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
    /** Refusals under NO_KEY not written yet: day → column → count. */
    this.unwritten = new Map();
    /** When the refusals under NO_KEY were last written, milliseconds. */
    this.writtenAt = -Infinity;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS keys (
      hash TEXT PRIMARY KEY,
      label TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      revoked_at INTEGER,
      valid_until TEXT
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS rooms (
      pin TEXT PRIMARY KEY,
      room_id TEXT NOT NULL UNIQUE,
      key_label TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      ends_at INTEGER NOT NULL,
      name TEXT NOT NULL DEFAULT ''
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS daily_stats (
      day TEXT NOT NULL,
      key_label TEXT NOT NULL,
      ${STAT_COLUMNS.map((column) => `${column} INTEGER NOT NULL DEFAULT 0`).join(',\n      ')},
      PRIMARY KEY (day, key_label)
    )`);
    // A Lobby made before a column existed gets it: a key's last day (T-300), the
    // room name (T-214), a count (T-204 had only `rooms_created`).
    this.#addMissingColumns('keys', ['valid_until'], 'TEXT');
    this.#addMissingColumns('rooms', ['name'], "TEXT NOT NULL DEFAULT ''");
    this.#addMissingColumns('daily_stats', STAT_COLUMNS, 'INTEGER NOT NULL DEFAULT 0');
  }

  /**
   * Adds the columns a table made by an older version does not have.
   * @param {'keys' | 'rooms' | 'daily_stats'} table
   * @param {readonly string[]} columns
   * @param {string} type the columns' type and default
   */
  #addMissingColumns(table, columns, type) {
    const have = new Set(this.sql.exec('SELECT name FROM pragma_table_info(?)', table).toArray().map((row) => row.name));
    for (const column of columns) {
      if (!have.has(column)) this.sql.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
    }
  }

  /**
   * Adds counts to the statistics of a day and a label.
   * @param {string} day `YYYY-MM-DD`
   * @param {string} label a key's label or NO_KEY
   * @param {Record<string, number>} counts column of STAT_COLUMNS → how many to add
   */
  #count(day, label, counts) {
    this.#writeUnwritten();
    this.#add(day, label, counts);
  }

  /**
   * Writes counts to a row of the statistics.
   * @param {string} day
   * @param {string} label
   * @param {Record<string, number>} counts
   */
  #add(day, label, counts) {
    const columns = Object.keys(counts);
    if (columns.length === 0) return;
    const values = columns.map((column) => counts[column]);
    this.sql.exec(
      `INSERT INTO daily_stats (day, key_label, ${columns.join(', ')}) VALUES (?, ?, ${columns.map(() => '?').join(', ')})
        ON CONFLICT (day, key_label) DO UPDATE SET ${columns.map((column) => `${column} = ${column} + excluded.${column}`).join(', ')}`,
      day, label, ...values,
    );
  }

  /**
   * Counts a refusal the Lobby makes, today.
   * @param {keyof typeof REFUSAL_COLUMNS} code
   * @param {string} label a key's label
   * @param {number} now milliseconds
   */
  #refused(code, label, now) {
    this.#count(dayOf(now), label, { [REFUSAL_COLUMNS[code]]: 1 });
  }

  /**
   * Counts a refusal before any key is known (label NO_KEY): in memory, written at most
   * once a minute (see the head of this file).
   * @param {'too-many-tries' | 'key-invalid'} code
   * @param {number} now milliseconds
   */
  #refusedNoKey(code, now) {
    const day = dayOf(now);
    const counts = this.unwritten.get(day) ?? {};
    const column = REFUSAL_COLUMNS[code];
    counts[column] = (counts[column] ?? 0) + 1;
    this.unwritten.set(day, counts);
    if (now - this.writtenAt >= MINUTE) {
      this.writtenAt = now;
      this.#writeUnwritten();
    }
  }

  /** Writes the refusals under NO_KEY kept in memory. */
  #writeUnwritten() {
    for (const [day, counts] of this.unwritten) this.#add(day, NO_KEY, counts);
    this.unwritten.clear();
  }

  /**
   * Stores a band access key under a given label: its hash and label only. The admin API
   * uses `createKey`, which picks the next label; tests store their own keys here.
   * @param {string} hash SHA-256 of the key, 64 hex digits (`hashKey` of band-key.js)
   * @param {string} label a label without personal data, e.g. `K-008`
   * @param {number} [now] milliseconds (tests pass their own)
   * @param {string | null} [validUntil] the last day of the key (UTC), `YYYY-MM-DD`; null for no end
   * @returns {boolean} true when stored; false when the hash or the label is taken
   */
  addKey(hash, label, now = Date.now(), validUntil = null) {
    if (typeof hash !== 'string' || !HASH_PATTERN.test(hash)) throw new TypeError('A key hash is 64 hex digits.');
    if (typeof label !== 'string' || !LABEL_PATTERN.test(label)) throw new TypeError('A key label looks like K-008.');
    return this.sql.exec('INSERT INTO keys (hash, label, created_at, valid_until) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING hash', hash, label, now, validUntil).toArray().length === 1;
  }

  /**
   * Stores a new key under the next free label: `K-001`, `K-002`, … (one more than the
   * highest; keys are never deleted, so a label is never given twice). The admin API
   * makes the key and shows it once (T-213); the Lobby gets only its hash.
   * @param {string} hash SHA-256 of the key, 64 hex digits (`hashKey` of band-key.js)
   * @param {string | null} validUntil the last day of the key (UTC), `YYYY-MM-DD`; null for no end
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {{ label: string, createdAt: number } | null} null when the hash is taken
   *   (a new random key never is) or no label is left
   */
  createKey(hash, validUntil, now = Date.now()) {
    const highest = Number(this.sql.exec("SELECT COALESCE(MAX(CAST(substr(label, 3) AS INTEGER)), 0) AS highest FROM keys").one().highest);
    const label = `K-${String(highest + 1).padStart(3, '0')}`;
    if (!LABEL_PATTERN.test(label)) return null;
    return this.addKey(hash, label, now, validUntil) ? { label, createdAt: now } : null;
  }

  /**
   * Every key with its use, in the order of their labels: the live rooms it leads now,
   * the rooms it created in the days the statistics keep (LIMITS.statsDays) and the last
   * day it created one (T-213). Never a hash.
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {{ label: string, createdAt: number, revokedAt: number | null, validUntil: string | null, liveRooms: number, roomsCreated: number, lastUsedDay: string | null }[]}
   */
  listKeys(now = Date.now()) {
    return this.sql.exec(`SELECT k.label, k.created_at, k.revoked_at, k.valid_until,
        (SELECT COUNT(*) FROM rooms r WHERE r.key_label = k.label AND r.ends_at > ?) AS live_rooms,
        (SELECT COALESCE(SUM(s.rooms_created), 0) FROM daily_stats s WHERE s.key_label = k.label) AS rooms_created,
        (SELECT MAX(s.day) FROM daily_stats s WHERE s.key_label = k.label AND s.rooms_created > 0) AS last_used_day
      FROM keys k ORDER BY CAST(substr(k.label, 3) AS INTEGER)`, now).toArray().map((row) => ({
      label: /** @type {string} */ (row.label),
      createdAt: Number(row.created_at),
      revokedAt: row.revoked_at === null ? null : Number(row.revoked_at),
      validUntil: /** @type {string | null} */ (row.valid_until),
      liveRooms: Number(row.live_rooms),
      roomsCreated: Number(row.rooms_created),
      lastUsedDay: /** @type {string | null} */ (row.last_used_day),
    }));
  }

  /**
   * Revokes a key: from now on it creates no room (`checkCreate`, `openRoom`), and the
   * entries of its rooms are dropped in the same step, so their PINs find no room and a
   * room still opening (create-room.js) can never be joined. The caller ends the rooms by
   * their ids (admin-room.js); a room that cannot be reached ends at its time. Revoking a
   * revoked key changes nothing and keeps its first time.
   * @param {string} label e.g. `K-008`
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {{ revokedAt: number, roomIds: string[] } | null} null when no key has the label
   */
  revokeKey(label, now = Date.now()) {
    if (typeof label !== 'string' || !LABEL_PATTERN.test(label)) return null;
    return this.storage.transactionSync(() => {
      const key = this.sql.exec('SELECT revoked_at FROM keys WHERE label = ?', label).toArray()[0];
      if (!key) return null;
      if (key.revoked_at !== null) return { revokedAt: Number(key.revoked_at), roomIds: [] };
      this.sql.exec('UPDATE keys SET revoked_at = ? WHERE label = ?', now, label);
      const roomIds = this.sql.exec('DELETE FROM rooms WHERE key_label = ? RETURNING room_id', label).toArray().map((row) => /** @type {string} */ (row.room_id));
      return { revokedAt: now, roomIds };
    });
  }

  /**
   * Changes the last day of a key (T-300), also of one already expired: the band goes on
   * with the same key. A revoked key stays revoked. Live rooms are not touched.
   * @param {string} label e.g. `K-008`
   * @param {string | null} validUntil the last day (UTC), `YYYY-MM-DD`; null for no end
   * @returns {boolean} false when no key has the label or it is revoked
   */
  setValidUntil(label, validUntil) {
    return this.sql.exec('UPDATE keys SET valid_until = ? WHERE label = ? AND revoked_at IS NULL RETURNING label', validUntil, label).toArray().length === 1;
  }

  /**
   * The key with a hash, if a room may be created with it now: the one place of what makes
   * a key usable, for `checkCreate` and `openRoom`. Only who holds the right key learns
   * that it expired.
   * @param {string | null} keyHash
   * @param {number} now milliseconds
   * @returns {{ label: string, refused?: 'key-expired' } | { label?: undefined, refused: 'key-invalid' }}
   */
  #usableKey(keyHash, now) {
    const key = typeof keyHash === 'string'
      ? this.sql.exec('SELECT label, valid_until FROM keys WHERE hash = ? AND revoked_at IS NULL', keyHash).toArray()[0]
      : undefined;
    if (!key) return { refused: 'key-invalid' };
    const label = /** @type {string} */ (key.label);
    // Days as `YYYY-MM-DD` compare as text; the last day itself still counts.
    return key.valid_until !== null && dayOf(now) > key.valid_until ? { label, refused: 'key-expired' } : { label };
  }

  /**
   * Every live room, newest first, for the admin (T-214). A room past its time is not
   * live, even before its entry is dropped.
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {{ id: string, pin: string, name: string, keyLabel: string, createdAt: number, endsAt: number }[]}
   *   `id` is the id of the room's Durable Object
   */
  listRooms(now = Date.now()) {
    return this.sql.exec('SELECT room_id, pin, name, key_label, created_at, ends_at FROM rooms WHERE ends_at > ? ORDER BY created_at DESC, pin', now).toArray().map((row) => ({
      id: /** @type {string} */ (row.room_id),
      pin: /** @type {string} */ (row.pin),
      name: /** @type {string} */ (row.name),
      keyLabel: /** @type {string} */ (row.key_label),
      createdAt: Number(row.created_at),
      endsAt: Number(row.ends_at),
    }));
  }

  /**
   * The daily statistics of the last days, today included, for the admin (T-215): newest
   * day first, one row per day and key label, none for a day without any count. The
   * refusals still in memory are written first, so the answer holds every count.
   * @param {number} days how many days in UTC, 1 to LIMITS.statsDays
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {{ from: string, to: string, stats: Record<string, string | number>[] }} each
   *   row holds `day`, `keyLabel` (or NO_KEY) and every count of STAT_COLUMNS (`countName`)
   */
  dailyStats(days, now = Date.now()) {
    if (!Number.isInteger(days) || days < 1 || days > LIMITS.statsDays) throw new TypeError('The statistics are read for 1 to LIMITS.statsDays days.');
    this.#writeUnwritten();
    const from = dayOf(now - (days - 1) * DAY);
    const to = dayOf(now);
    const rows = this.sql.exec('SELECT * FROM daily_stats WHERE day BETWEEN ? AND ? ORDER BY day DESC, key_label', from, to).toArray();
    return {
      from,
      to,
      stats: rows.map((row) => ({
        day: /** @type {string} */ (row.day),
        keyLabel: /** @type {string} */ (row.key_label),
        ...Object.fromEntries(STAT_COLUMNS.map((column) => [countName(column), Number(row[column])])),
      })),
    };
  }

  /**
   * The first check of a try to create a room, before the Worker reads its upload: the
   * address within its tries, then the key usable (known, not revoked, not expired), so
   * any other costs no unpacking or checking. Each call counts a try of the address; a key
   * not valid counts as a wrong key too (live-room.md, *Security*), an expired one does not:
   * it is no guess. `openRoom` checks the key
   * again, as one step with the limits.
   * @param {string | null} keyHash the hash of the key (`hashKey`)
   * @param {string} address the caller's address (`addressOf` of address.js)
   * @param {number} [now] milliseconds (tests pass their own)
   * @returns {'ok' | 'too-many-tries' | 'key-invalid' | 'key-expired'}
   */
  checkCreate(keyHash, address, now = Date.now()) {
    if (typeof address !== 'string' || address === '') throw new TypeError('An address is required.');
    if (this.tries.over('create', address, now) || this.tries.over('key', address, now)) {
      this.#refusedNoKey('too-many-tries', now);
      return 'too-many-tries';
    }
    this.tries.count('create', address, now);
    const key = this.#usableKey(keyHash, now);
    if (!key.refused) return 'ok';
    if (key.refused === 'key-expired') {
      this.#refused('key-expired', key.label, now);
      return 'key-expired';
    }
    this.tries.count('key', address, now);
    this.#refusedNoKey('key-invalid', now);
    return 'key-invalid';
  }

  /**
   * Opens a new room: checks the key and the limits, then gives the room a PIN that no
   * live room has. The checks go in this order, so a wrong key learns nothing about the
   * service: the key (`key-invalid`, `key-expired`), the live rooms and the rooms of today of the whole
   * service (`busy`), the key's live rooms (`key-rooms-limit`), the key's rooms of today
   * (`key-daily-limit`). A room past its time no longer counts and its PIN is free again,
   * even before the room unregisters. A room opens once: a second call with the same
   * room id throws (the column is unique).
   * @param {string | null} keyHash the hash of the band access key (`hashKey`); null
   *   when the app sent no key or no valid one
   * @param {string} roomId the id of the room's Durable Object
   * @param {number} [now] the time of creation, milliseconds (tests pass their own)
   * @param {string} [name] the room name, for the admin's list (`listRooms`)
   * @returns {Promise<{ pin: string, keyLabel: string, createdAt: number, endsAt: number } | { refused: 'key-invalid' | 'key-expired' | 'busy' | 'key-rooms-limit' | 'key-daily-limit' }>}
   */
  async openRoom(keyHash, roomId, now = Date.now(), name = '') {
    if (typeof roomId !== 'string' || roomId === '') throw new TypeError('A room id is required.');
    const key = this.#usableKey(keyHash, now);
    if (key.refused) return { refused: key.refused };
    const { label } = key;

    const day = dayOf(now);
    this.#dropEndedRooms(now);
    this.sql.exec('DELETE FROM daily_stats WHERE day < ?', dayOf(now - (LIMITS.statsDays - 1) * DAY));

    const one = (query, ...values) => Number(this.sql.exec(query, ...values).one().count);
    const refuse = (code) => {
      this.#refused(code, label, now);
      return { refused: code };
    };
    if (one('SELECT COUNT(*) AS count FROM rooms') >= LIMITS.liveRoomsTotal) return refuse('busy');
    if (one('SELECT COALESCE(SUM(rooms_created), 0) AS count FROM daily_stats WHERE day = ?', day) >= LIMITS.roomsPerDayTotal) return refuse('busy');
    if (one('SELECT COUNT(*) AS count FROM rooms WHERE key_label = ?', label) >= LIMITS.liveRoomsPerKey) return refuse('key-rooms-limit');
    if (one('SELECT COALESCE(SUM(rooms_created), 0) AS count FROM daily_stats WHERE day = ? AND key_label = ?', day, label) >= LIMITS.roomsPerKeyPerDay) return refuse('key-daily-limit');

    const endsAt = now + LIMITS.roomLifetimeHours * HOUR;
    for (let tries = 0; tries < PIN_TRIES; tries += 1) {
      const pin = randomPin();
      const opened = this.storage.transactionSync(() => {
        const taken = this.sql.exec('INSERT INTO rooms (pin, room_id, key_label, created_at, ends_at, name) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(pin) DO NOTHING RETURNING pin', pin, roomId, label, now, endsAt, name).toArray();
        if (taken.length !== 1) return false;
        this.#count(day, label, { rooms_created: 1 });
        return true;
      });
      if (opened) {
        if ((await this.storage.getAlarm()) === null) await this.storage.setAlarm(Date.now() + LIMITS.lobbyCheckMinutes * MINUTE);
        return { pin, keyLabel: label, createdAt: now, endsAt };
      }
    }
    // No free PIN found: the global cap of live rooms keeps this from happening.
    return refuse('busy');
  }

  /**
   * Counts an upload refused as too big (songs or bytes) for its key: the Worker reads
   * the upload after `checkCreate`, so the Lobby does not see this refusal itself.
   * @param {string} keyHash the hash of the key, valid at `checkCreate`
   * @param {number} [now] milliseconds (tests pass their own)
   */
  refuseUpload(keyHash, now = Date.now()) {
    const key = typeof keyHash === 'string' ? this.sql.exec('SELECT label FROM keys WHERE hash = ?', keyHash).toArray()[0] : undefined;
    if (key) this.#refused('too-big', /** @type {string} */ (key.label), now);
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
    if (this.tries.over('pin', address, now)) {
      this.#refusedNoKey('too-many-tries', now);
      return { refused: 'too-many-tries' };
    }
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
   * A room that ended frees its PIN (as `freePin`) and adds its counts to the statistics
   * of the day it was created: one more room ended, and what it counted itself. The counts
   * are added even when the hourly check already dropped the room's entry (its alarm may
   * come a little after its time); a room reports once, as it deletes itself right after.
   * @param {string} pin
   * @param {string} roomId
   * @param {{ keyLabel: string, createdAt: number, membersJoined: number, songsSwitched: number, refusedRoomFull: number, refusedMessages: number }} report
   * @returns {boolean} true when the PIN was freed
   */
  endRoom(pin, roomId, report) {
    const { keyLabel, createdAt } = report ?? {};
    if (typeof keyLabel !== 'string' || !LABEL_PATTERN.test(keyLabel)) throw new TypeError('A key label looks like K-008.');
    if (!Number.isInteger(createdAt) || createdAt < 0) throw new TypeError('A room has its time of creation.');
    /** @type {Record<string, number>} */
    const counts = { rooms_ended: 1 };
    for (const [name, column] of Object.entries(REPORT_COLUMNS)) {
      const value = report[name];
      if (!Number.isInteger(value) || value < 0) throw new TypeError(`A room reports ${name} as a count.`);
      if (value > 0) counts[column] = value;
    }
    return this.storage.transactionSync(() => {
      this.#count(dayOf(createdAt), keyLabel, counts);
      return this.freePin(pin, roomId);
    });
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
    this.#writeUnwritten();
    const dropped = this.#dropEndedRooms(now);
    if (dropped > 0) console.log(`The Lobby's hourly check dropped ${dropped} room(s) that did not unregister.`);
    const live = Number(this.sql.exec('SELECT COUNT(*) AS count FROM rooms').one().count);
    if (live > 0) await this.storage.setAlarm(Date.now() + LIMITS.lobbyCheckMinutes * MINUTE);
    else await this.storage.deleteAlarm();
    return dropped;
  }

  /**
   * When the Lobby checks its rooms next (for tests).
   * @returns {Promise<number | null>} milliseconds, or null while no check is set
   */
  nextCheckAt() {
    return this.storage.getAlarm();
  }
}
