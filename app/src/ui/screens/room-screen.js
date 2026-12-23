// The leader's room screen (live-room.md, *Letting people in*; T-222), `#/room/<PIN>`:
// follows the room (data/room/led-room-connections.js) and shows who is in and who wants to
// join as it changes. The questions are ui/room-questions.js. A room this device does not
// lead, or one that ended, shows the Band screen; a room that ends while shown says so,
// one the leader ends here (T-225) closes the screen. The keys of Back close it too; after
// play mode closed by a key, Play is marked (keyboard-and-pedal.md, *Live room*).

import { getLedRoom } from '../../data/led-rooms-repository.js';
import { answerRequest, endLedRoom, followLedRoom, sendToLedRoom } from '../../data/room/led-room-connections.js';
import { inviteText } from '../../domain/room-messages.js';
import { COPIED_TIME } from '../clipboard.js';
import { delegate } from '../events.js';
import { render } from '../html.js';
import { renderKeepingFocus } from '../keep-focus.js';
import { onCommands } from '../keys.js';
import { ledRoomContinueId } from '../led-room-place.js';
import { markPlayedLink } from '../list-keys.js';
import { createRoomQuestions } from '../room-questions.js';
import { joinHash } from '../routes.js';
import { canShareText, shareText } from '../share-text.js';
import { RIGHT_ACTION } from '../components/right-button.js';
import { END_ROOM_ACTION, LOCK_ACTION } from '../components/room-controls.js';
import { ANSWER_ACTION, REMOVE_MEMBER_ACTION, ROOM_LIVE_ID, ROOM_QUESTION_ID, ROOM_STATUS_ID, SHARE_LINK_ACTION, roomLive, roomStatus, roomView } from '../views/room-view.js';

/** @returns {import('../router.js').Screen} */
export function createRoomScreen() {
  return {
    // null for a room this device does not lead: the router shows the Band screen
    async load({ pin }) {
      const room = await getLedRoom(pin);
      return room && { room, continueId: await ledRoomContinueId(room) };
    },

    show(root, /** @type {import('../led-room-place.js').LedRoomPlace} */ { room, continueId }, navigation) {
      const followed = followLedRoom(room, (state, refusal) => {
        live = { ...live, state, refusal: refusal ?? live.refusal };
        questions.update(state);
        if (state.code === 'left') navigation.close();
        else draw();
      });
      /** @type {import('../views/room-view.js').RoomLive} */
      let live = { room, continueId, state: followed.state, refusal: null, canShare: canShareText(), copy: null };
      let copiedTimer;
      render(root, roomView({ ...live, now: new Date() }));
      window.scrollTo(0, 0);
      markPlayedLink(root, navigation);
      const place = /** @type {HTMLElement} */ (root.querySelector(`#${ROOM_LIVE_ID}`));

      const status = /** @type {HTMLElement} */ (root.querySelector(`#${ROOM_STATUS_ID}`));
      let shownStatus = String(roomStatus(live));

      function draw() {
        renderKeepingFocus(place, roomLive(live));
        // Only a new line is written, so a screen reader says it once.
        const line = roomStatus(live);
        if (String(line) !== shownStatus) render(status, line);
        shownStatus = String(line);
      }

      /** Every new action takes away the line about the refused one before it. */
      const act = (/** @type {() => unknown} */ action) => {
        live = { ...live, refusal: null };
        action();
      };
      const send = (message) => act(() => sendToLedRoom(room, message));
      const questions = createRoomQuestions(/** @type {HTMLElement} */ (root.querySelector(`#${ROOM_QUESTION_ID}`)), {
        answer: (answer) => act(() => answerRequest(room, answer)),
        remove: (memberId) => send({ type: 'remove', memberId }),
        end: () => act(() => endLedRoom(room)),
      });
      questions.update(live.state);

      const memberOf = (button) => live.state.status === 'online' && live.state.members.find(({ id }) => id === button.getAttribute('data-item'));
      const share = async () => {
        const result = await shareText(inviteText(room, new URL(`./${joinHash(room.pin)}`, location.href).href));
        if (!place.isConnected) return;
        live = { ...live, copy: result === 'copied' || result === 'failed' ? result : null };
        draw();
        clearTimeout(copiedTimer);
        if (result === 'copied') copiedTimer = setTimeout(() => { live = { ...live, copy: null }; draw(); }, COPIED_TIME);
      };
      const changeRight = (_event, button) => {
        const member = memberOf(button);
        if (member) send({ type: 'can-switch', memberId: member.id, canSwitch: !member.canSwitch });
      };
      const removeMember = async (_event, button) => {
        const member = memberOf(button);
        if (member) await questions.remove(member, button);
      };

      const stops = [
        delegate(root, 'click', {
          back: navigation.close,
          [SHARE_LINK_ACTION]: share,
          [ANSWER_ACTION]: questions.answerNow,
          [RIGHT_ACTION]: changeRight,
          [REMOVE_MEMBER_ACTION]: removeMember,
          [LOCK_ACTION]: () => send({ type: 'lock', locked: !live.state.locked }),
          [END_ROOM_ACTION]: (_event, button) => { if (live.state.status === 'online') questions.end(button); },
        }),
        onCommands(document, { back: navigation.close }),
        followed.stop,
        questions.stop,
        () => clearTimeout(copiedTimer),
      ];
      return () => stops.forEach((stop) => stop());
    },
  };
}
