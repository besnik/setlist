// The current song of a live room as one device knows it (live-room.md, *Switching songs*):
// a position in the setlist, from 0. The room tells every device each switch, also the one
// that made it, in the order they happened. A device that switches twice in a row therefore
// hears of its first switch after it already made the second: until the room has confirmed
// all its own switches, it keeps the last of them, so the song never jumps back and forth.
// Pure: a new value for every change.

/**
 * @typedef {object} RoomSong
 * @property {number | null} room what the room said last; null before its first word
 * @property {number[]} sent this device's switches the room has not confirmed yet, in order
 */

/** @type {RoomSong} */
export const NO_SONG = Object.freeze({ room: null, sent: [] });

/** The song to show as the room's. @param {RoomSong} song @returns {number | null} */
export const currentSong = ({ room, sent }) => sent.at(-1) ?? room;

/** The room says where it is to a device that just connected: what was on its way is lost. @param {number} song @returns {RoomSong} */
export const songOnEntry = (song) => ({ room: song, sent: [] });

/** This device switched the room. @param {RoomSong} song @param {number} to @returns {RoomSong} */
export const songSent = ({ room, sent }, to) => ({ room, sent: [...sent, to] });

/** The room switched, by this device or another. @param {RoomSong} song @param {number} to @returns {RoomSong} */
export const songHeard = ({ sent }, to) => ({ room: to, sent: sent[0] === to ? sent.slice(1) : sent });

/** The room refused a switch, or the connection was lost: only what the room said counts. @param {RoomSong} song @returns {RoomSong} */
export const songsDropped = ({ room }) => ({ room, sent: [] });
