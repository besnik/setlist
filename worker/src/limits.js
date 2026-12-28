// All limits of the live room server and the one table of its error answers
// (live-room.md, *Limits* and *Messages*; ADR P-0016). No other module holds a number
// that limits what a client may do, or an error code.
// Conservative values, each confirmed by the CEO; loosened only when the statistics show
// a need.

import { MAX_NICKNAME_LENGTH } from '../../app/src/domain/nickname.js';
import { MAX_ROOM_NAME_LENGTH } from '../../app/src/domain/room-name.js';

/** The limits, by name; the unit is in the comment. */
export const LIMITS = Object.freeze({
  // The setlist of a room (T-205; CEO, 2026-12-21): a gig of 3 hours is about 36–50
  // songs, and 50 long songs with chords are about 300 KB. A song's own fields (its
  // text at most 50,000 characters, the title…) keep the limits of the app's song
  // format (app/src/domain/song-fields.js), which checks every song of the upload.
  songsPerSetlist: 50, // songs
  uploadCompressedBytes: 128 * 1024, // bytes of the gzip body
  uploadUnpackedBytes: 512 * 1024, // bytes; unpacking stops here

  // Texts from people (T-207).
  roomNameLength: MAX_ROOM_NAME_LENGTH, // characters, shared with the app
  nicknameLength: MAX_NICKNAME_LENGTH, // characters, shared with the app

  // One room (T-207, T-210; CEO, 2026-12-21). No limit of requests per address: a band
  // on the Wi-Fi of a club shares one address (address.js).
  membersPerRoom: 12,
  waitingRequestsPerRoom: 10,
  // Open WebSockets have limits by who they are (CEO, 2026-12-23), so one kind never takes
  // the place of another; waiting requests have theirs above. One more closes the oldest.
  silentSocketsPerRoom: 10, // that have not said who they are
  socketsPerPerson: 3, // of the leader, and of each member
  messageBytes: 1024, // one WebSocket message, in UTF-8; a longer one closes its socket
  messagesPerMember: 20, // of one socket in messagesWindowSeconds; more closes the socket
  messagesWindowSeconds: 10,

  // One band access key (T-204): days in UTC.
  liveRoomsPerKey: 3, // at once
  roomsPerKeyPerDay: 10,
  keyMonths: 3, // how long a new key is valid when the admin does not say (T-300; CEO, 2026-12-28)

  // One address (T-210; CEO, 2026-12-21): counted in the Lobby's memory (address-tries.js).
  roomsPerAddressPerMinute: 5, // every try to create a room
  pinTriesPerAddressPerMinute: 5, // only PINs of no live room (CEO, 2026-12-20: at most 5)
  failedKeyChecksPerAddressPerHour: 10, // only keys not valid or revoked

  // The admin area (T-212; CEO, 2026-12-21): every call of one address, before its token
  // is checked. Enforced by the Rate Limiting binding `ADMIN_LIMIT` of wrangler.jsonc,
  // whose `simple.limit` must be this value (a runtime test checks it).
  adminCallsPerAddressPerMinute: 20,

  // The whole service, so a flood never uses up the free limits of Cloudflare (T-204);
  // days in UTC, as Cloudflare's own free limits.
  liveRoomsTotal: 200,
  roomsPerDayTotal: 1000,

  // The lifetime of a room (T-206).
  roomLifetimeHours: 24, // a fixed cap, not "without activity"
  lobbyCheckMinutes: 60, // the Lobby drops rooms past their time, while any room is live

  // What the Lobby keeps (T-204): the daily statistics, so its tables never grow without end.
  statsDays: 800, // days; a little over two years (CEO, 2026-12-21)
});

/**
 * The error answers of the API: code → HTTP status. The body is always
 * `{ "error": { "code": … } }`; the app maps each code to its line (live-room.md,
 * *Messages*) and the server never sends text. A code of the spec's table that only the
 * app can know (no network) has no row. `error()` of answers.js refuses a code not here.
 */
export const ERRORS = Object.freeze({
  // Situations of the spec's table.
  'room-not-found': 404, // no live room with the PIN
  'room-locked': 409,
  'room-full': 409, // members, waiting requests or silent sockets
  rejected: 403, // the leader did not let the member in
  removed: 403, // the leader removed the member from the room (T-209)
  'nickname-taken': 409,
  'key-invalid': 403, // missing, not valid or revoked
  'key-expired': 403, // the right key, past its last day (T-300)
  'key-rooms-limit': 429, // the key already leads its live rooms
  'key-daily-limit': 429,
  'too-big': 413, // the setlist or a message
  'too-many-tries': 429,
  busy: 503, // global caps, Cloudflare's free limits
  update: 426, // the app is too old for the server
  unavailable: 500, // anything else (400 for an app newer than the server)
  // Technical answers.
  'bad-request': 400, // input that is not what the API takes
  'not-allowed': 403, // a member without the right to switch songs tried (the app moves only its own view), or a page of another origin opens the socket
  'not-found': 404, // no such address
  unauthorized: 401, // a call of the admin area without the admin token (T-212); the app never gets it
  method: 405,
});
