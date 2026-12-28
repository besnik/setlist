// The Start a room screen (live-room.md, *Start a room*; T-222), `#/start-room` and
// `#/start-room/<setlist id>` (that setlist comes first, chosen): one setlist and the room
// name, filled in from the setlist until the user types one. Create room sends the setlist
// (data/room/room-client.js), keeps the room on the device and shows its screen in place of
// this one. A refused key asks for another and tries again; any other failure changes
// nothing and says why above the button. A device in a room, as a member or as its
// leader, cannot start one: the screen then only says so.

import { listSongs } from '../../data/song-repository.js';
import { listSetlists } from '../../data/setlist-repository.js';
import { getBandKey } from '../../data/settings-repository.js';
import { listLedRooms, saveLedRoom } from '../../data/led-rooms-repository.js';
import { memberRoomName } from '../../data/room/member-room-connection.js';
import { createRoom } from '../../data/room/room-client.js';
import { bandKeyLine, roomLine } from '../wording/room-messages.js';
import { cleanRoomName, roomNameError, roomNameOf } from '../../domain/room-name.js';
import { setlistSongs, sortSetlists } from '../../domain/setlists.js';
import { askBandKey } from '../band-key-flow.js';
import { fieldMessage, warnLine } from '../components/form-lines.js';
import { closeDialogs } from '../dialogs.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { log } from '../log.js';
import { roomHash } from '../routes.js';
import {
  CHOOSE_ACTION, CREATE_ACTION, CREATE_MESSAGE_ID, ROOM_NAME_ACTION, ROOM_NAME_ID, ROOM_NAME_MESSAGE_ID,
  startRoomView,
} from '../views/start-room-view.js';
import { t } from '../texts.js';
import { fieldErrorText } from '../wording/field-errors.js';

/** @typedef {import('../../data/room/room-packing.js').RoomSetlist} RoomSetlist */
/** @typedef {{ leads: import('../../domain/led-room.js').LedRoom | null, choices: RoomSetlist[] }} StartRoomData
 *  leads: a live room this device leads; choices: the setlists with songs, the one of the address first */

/** @returns {import('../router.js').Screen} */
export function createStartRoomScreen() {
  return {
    /** @returns {Promise<StartRoomData>} */
    async load({ id }) {
      const [{ setlists }, { songs }, [leads = null]] = await Promise.all([listSetlists(), listSongs(), listLedRooms()]);
      const choices = sortSetlists(setlists).map((setlist) => ({ setlist, songs: setlistSongs(setlist, songs) })).filter((choice) => choice.songs.length > 0);
      return { leads, choices: [...choices.filter(({ setlist }) => setlist.id === id), ...choices.filter(({ setlist }) => setlist.id !== id)] };
    },

    show(root, /** @type {StartRoomData} */ { leads, choices }, navigation) {
      const memberOf = memberRoomName();
      let chosen = memberOf === null && leads === null ? choices[0] : undefined;
      let typed = false; // the name is the user's: choosing a setlist keeps it
      let creating = false;
      let shown = true;
      const offline = () => (navigator.onLine ? null : roomLine('offline'));
      render(root, startRoomView({ memberOf, leads, choices, name: chosen ? roomNameOf(chosen.setlist.name) : '', message: offline() }));
      window.scrollTo(0, 0);

      const part = (id) => /** @type {HTMLElement} */ (root.querySelector(`#${id}`));
      const field = /** @type {HTMLInputElement | null} */ (part(ROOM_NAME_ID));
      const say = (/** @type {string | null} */ message) => { if (shown && chosen) render(part(CREATE_MESSAGE_ID), warnLine(message)); };
      const sayName = (/** @type {string | null} */ message) => {
        render(part(ROOM_NAME_MESSAGE_ID), fieldMessage(message));
        field.setAttribute('aria-invalid', String(message !== null));
      };

      const choose = (_event, radio) => {
        chosen = choices.find(({ setlist }) => setlist.id === radio.value);
        if (!typed) field.value = roomNameOf(chosen.setlist.name);
        say(offline());
      };
      const typeName = () => {
        typed = true;
        sayName(null);
      };

      const create = async (_event, button) => {
        if (creating) return;
        const name = cleanRoomName(field.value);
        const error = roomNameError(name);
        sayName(fieldErrorText(error));
        if (error !== null) return field.focus();
        say(offline());
        if (!navigator.onLine) return;
        creating = true;
        button.textContent = t('startRoom.creating');
        try {
          await createAndOpen(name, chosen, button);
        } finally {
          creating = false;
          button.textContent = t('startRoom.create');
        }
      };

      /** Creates the room with the kept key, asking for one while there is none to use. */
      const createAndOpen = async (name, { setlist, songs }, button) => {
        const roomSetlist = { setlist: { ...setlist, songIds: songs.map((song) => song.id) }, songs };
        let bandKey = await getBandKey() || (shown && await askBandKey(button));
        while (bandKey && shown) {
          try {
            const room = await createRoom({ bandKey, name, roomSetlist });
            // Kept also when the user left meanwhile: the room lives, the Band screen shows it.
            await saveLedRoom({ ...room, ...roomSetlist });
            if (shown) await navigation.replace(roomHash(room.pin));
            return;
          } catch (failure) {
            if (failure?.name !== 'RoomError') throw failure;
            const keyLine = bandKeyLine(failure.code);
            if (keyLine === null) {
              log.warn(`No room created (${failure.code})`, failure);
              return say(roomLine(failure.code));
            }
            bandKey = shown && await askBandKey(button, keyLine);
          }
        }
      };

      const network = () => say(offline());
      window.addEventListener('online', network);
      window.addEventListener('offline', network);
      const stops = [
        delegate(root, 'click', { back: navigation.close, [CREATE_ACTION]: create }),
        delegate(root, 'change', { [CHOOSE_ACTION]: choose }),
        delegate(root, 'input', { [ROOM_NAME_ACTION]: typeName }),
        onKeys(document, { Escape: navigation.close }),
      ];
      return () => {
        shown = false;
        window.removeEventListener('online', network);
        window.removeEventListener('offline', network);
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },
  };
}
