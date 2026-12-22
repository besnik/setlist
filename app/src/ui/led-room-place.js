// The song to continue with in a room this device leads (live-room.md, *Band tab*): used
// only while the app does not know the room's current song (offline after a restart).

import { getResume } from '../data/settings-repository.js';
import { ledRoomPlaceId } from '../domain/led-room.js';
import { continueSongId } from '../domain/resume.js';

/** @typedef {{ room: import('../domain/led-room.js').LedRoom, continueId: string | null }} LedRoomPlace */

/** @param {import('../domain/led-room.js').LedRoom} room @returns {Promise<string | null>} */
export const ledRoomContinueId = async (room) => continueSongId(await getResume(ledRoomPlaceId(room.pin)), room.songs);
