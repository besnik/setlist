// What the app says when a live room refuses or fails (live-room.md, *Messages*): one line
// for a code of data/room/room-error.js or the reason a room was left; and the state of the
// connection to a room. A band access key that cannot be used has its own
// question (ui/band-key-flow.js) and is not here. Pure.

const LINES = Object.freeze({
  offline: 'You are offline. Connect to the internet to join or start a room.',
  'room-not-found': 'No live room has this PIN. Check it with your leader.',
  'room-locked': 'The room is locked.',
  'room-full': 'The room is full.',
  rejected: 'The leader did not let you in.',
  removed: 'The leader removed you from the room.',
  'nickname-taken': 'Somebody in this room already uses this nickname. Choose another.',
  'room-ended': 'The room ended.',
  left: 'You left the room.',
  'key-rooms-limit': 'You already lead 3 live rooms. End one first.',
  'key-daily-limit': 'This key started its rooms for today. Try again tomorrow.',
  'too-big': 'This setlist is too big for a live room (at most 50 songs).',
  'too-many-tries': 'Too many tries. Wait a minute and try again.',
  busy: 'Live rooms are busy right now. Try again later. Your setlists still play.',
  update: 'Update the app to use live rooms.',
});

/**
 * @param {string} code
 * @returns {string}
 */
export const roomLine = (code) => (Object.hasOwn(LINES, code) ? LINES[code] : 'Live rooms are not available now. Try again later.');

/**
 * The state of the connection to a room, while there is none.
 * @param {string} connection 'connecting', 'offline', or any other state
 * @returns {string | null} null: not about the connection, the screen says its own state
 */
export function connectionLine(connection) {
  if (connection === 'connecting') return 'Connecting…';
  return connection === 'offline' ? 'Offline. Connecting again…' : null;
}

/**
 * The text a leader sends to the band: the PIN first, for who has the app
 * (an iPhone opens a link in Safari, not in the app on the Home Screen), then the link to
 * join for who does not.
 * @param {{ name: string, pin: string }} room
 * @param {string} link
 * @returns {string}
 */
export const inviteText = ({ name, pin }, link) => `Join our live room “${name}” in Setlist.\nPIN ${pin} (in the app: Band → Join a room)\nNo app? ${link}`;
