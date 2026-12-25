// The Join a room screen (live-room.md, *Join a room*; T-223), `#/join`, or
// `#/join/<PIN>` from the link to join (T-227), which fills the PIN in: the PIN and the
// nickname, then the wait for the leader, then the setlist to play. The room is
// data/room/member-room-connection.js: leaving the screen keeps the request waiting, and
// the Live room card shows it. A refusal shows the form again with what was typed and says
// why. The nickname typed here is for this room; the setting stays as it is.

import { listLedRooms } from '../../data/led-rooms-repository.js';
import { askToJoin, leaveMemberRoom } from '../../data/room/member-room-connection.js';
import { getNickname } from '../../data/settings-repository.js';
import { PIN_LENGTH, nicknameError, pinDigits, pinError } from '../../domain/member-room.js';
import { readNickname } from '../../domain/nickname.js';
import { roomLine } from '../wording/room-messages.js';
import { CANCEL_JOIN_ACTION } from '../components/member-room.js';
import { fieldMessage, warnLine } from '../components/form-lines.js';
import { delegate, onKeys } from '../events.js';
import { followGuestRoom, loadGuest } from '../guest-room.js';
import { render } from '../html.js';
import { renderKeepingFocus } from '../keep-focus.js';
import {
  JOIN_ACTION, JOIN_BUTTON_ID, JOIN_MESSAGE_ID, JOIN_PLACE_ID, JOIN_STEP_ID, NICKNAME_ACTION, NICKNAME_ID,
  NICKNAME_MESSAGE_ID, PIN_ACTION, PIN_ID, PIN_MESSAGE_ID, joinForm, joinView, joinedPart,
} from '../views/join-view.js';
import { t } from '../texts.js';
import { fieldErrorText } from '../wording/field-errors.js';

/** @typedef {{ leads: boolean, pin: string, nickname: string, kept: import('../guest-room.js').KeptGuest }} JoinData */

/** The field to correct after a refusal; Join for any other. */
const REFUSED_FIELD = { 'room-not-found': PIN_ID, 'nickname-taken': NICKNAME_ID };

/** @returns {import('../router.js').Screen} */
export function createJoinScreen() {
  return {
    /** @param {import('../routes.js').Route} route @returns {Promise<JoinData>} */
    async load(route) {
      const [ledRooms, nickname, kept] = await Promise.all([listLedRooms(), getNickname(), loadGuest()]);
      return { leads: ledRooms.length > 0, pin: 'pin' in route && route.pin ? route.pin : '', nickname, kept };
    },

    show(root, /** @type {JoinData} */ { leads, pin, nickname, kept }, navigation) {
      /** @type {string | null} the step shown: 'form', 'waiting' or 'in' */
      let step = null;
      let asking = false; // the room has not answered yet
      /** @type {string | null} */
      let told = null; // the status drawn last: an end is said once
      render(root, joinView());
      window.scrollTo(0, 0);
      const part = (id) => /** @type {HTMLElement} */ (root.querySelector(`#${id}`));
      const field = (id) => /** @type {HTMLInputElement} */ (part(id));
      const place = part(JOIN_PLACE_ID);

      const say = (/** @type {string | null} */ message) => render(part(JOIN_MESSAGE_ID), warnLine(message));
      const sayField = (id, messageId, /** @type {string | null} */ message) => {
        render(part(messageId), fieldMessage(message));
        field(id).setAttribute('aria-invalid', String(message !== null));
      };

      const followed = followGuestRoom(kept, draw);
      draw(followed.now);

      /** @param {import('../guest-room.js').GuestRoom} now */
      function draw({ member, ...guest }) {
        const before = step;
        const news = member?.status !== told;
        told = member?.status ?? null;
        step = member?.status === 'waiting' || member?.status === 'in' ? member.status : 'form';
        if (step !== 'form') {
          const onHeading = document.activeElement?.id === JOIN_STEP_ID;
          renderKeepingFocus(place, joinedPart({ ...guest, member }));
          if (onHeading || (before !== null && before !== step)) part(JOIN_STEP_ID).focus();
          return;
        }
        if (before !== 'form') render(place, joinForm({ leads, pin, nickname }));
        if (leads) return;
        asking = member?.status === 'asking';
        part(JOIN_BUTTON_ID).textContent = asking ? t('joinRoom.joining') : t('joinRoom.join');
        if (member?.status === 'ended' && news) {
          say(roomLine(member.code));
          part(REFUSED_FIELD[member.code] ?? JOIN_BUTTON_ID).focus();
        } else if (before !== 'form') {
          sayNetwork();
          part(nextId()).focus();
        }
      }

      /** What is left to do in the form: the first empty field, else Join. */
      function nextId() {
        if (pin.length < PIN_LENGTH) return PIN_ID;
        return nickname === '' ? NICKNAME_ID : JOIN_BUTTON_ID;
      }

      function sayNetwork() {
        if (step === 'form' && !leads) say(navigator.onLine ? null : roomLine('offline'));
      }

      const typePin = (_event, input) => {
        const digits = pinDigits(input.value);
        if (input.value !== digits) input.value = digits;
        const completed = digits.length === PIN_LENGTH && pin.length < PIN_LENGTH;
        pin = digits;
        sayField(PIN_ID, PIN_MESSAGE_ID, null);
        // A phone's number keyboard has no key to go on.
        if (completed && field(NICKNAME_ID).value === '') field(NICKNAME_ID).focus();
      };
      const typeNickname = (_event, input) => {
        nickname = input.value;
        sayField(NICKNAME_ID, NICKNAME_MESSAGE_ID, null);
      };
      const join = (event) => {
        event.preventDefault();
        if (asking) return;
        const name = readNickname(nickname);
        const errors = [[PIN_ID, PIN_MESSAGE_ID, pinError(pin)], [NICKNAME_ID, NICKNAME_MESSAGE_ID, nicknameError(name)]];
        errors.forEach(([id, messageId, error]) => sayField(id, messageId, fieldErrorText(error)));
        sayNetwork();
        const wrong = errors.find(([, , error]) => error !== null);
        if (wrong) field(wrong[0]).focus();
        else if (navigator.onLine) askToJoin({ pin, nickname: name });
      };
      const play = (event, link) => {
        event.preventDefault();
        return navigation.replace(link.getAttribute('href')); // closing play mode leads to the Band screen
      };

      window.addEventListener('online', sayNetwork);
      window.addEventListener('offline', sayNetwork);
      const stops = [
        delegate(root, 'click', { back: navigation.close, [CANCEL_JOIN_ACTION]: leaveMemberRoom, 'play-guest': play }),
        delegate(root, 'submit', { [JOIN_ACTION]: join }),
        delegate(root, 'input', { [PIN_ACTION]: typePin, [NICKNAME_ACTION]: typeNickname }),
        onKeys(document, { Escape: navigation.close }),
        followed.stop,
      ];
      return () => {
        window.removeEventListener('online', sayNetwork);
        window.removeEventListener('offline', sayNetwork);
        stops.forEach((stop) => stop());
      };
    },
  };
}
