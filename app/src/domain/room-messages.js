// What the app says when a live room refuses or fails (live-room.md, *Messages*): one line
// for a code of data/room/room-error.js. A band access key that cannot be used has its own
// question (ui/band-key-flow.js) and is not here. Pure.

const LINES = Object.freeze({
  offline: 'You are offline. Connect to the internet to join or start a room.',
  'room-full': 'The room is full.',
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
 * The text a leader sends to the band. The link to join comes with T-227.
 * @param {{ name: string, pin: string }} room
 * @returns {string}
 */
export const inviteText = ({ name, pin }) => `Join our live room “${name}” in Setlist: PIN ${pin}`;
