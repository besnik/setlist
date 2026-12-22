// The leader's room screen (live-room.md, *Letting people in*; T-222), `#/room/<PIN>`:
// follows the room (data/room/led-room-connections.js) and shows who is in and who wants to
// join as it changes. The questions are ui/room-questions.js. A room this device does not
// lead, or one that ended, shows the Band screen; a room that ends while shown says so.

import { getLedRoom } from '../../data/led-rooms-repository.js';
import { followLedRoom, sendToLedRoom } from '../../data/room/led-room-connections.js';
import { inviteText } from '../../domain/room-messages.js';
import { COPIED_TIME } from '../clipboard.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { createRoomQuestions } from '../room-questions.js';
import { canShareText, shareText } from '../share-text.js';
import { ANSWER_ACTION, REMOVE_MEMBER_ACTION, RIGHT_ACTION, ROOM_LIVE_ID, ROOM_QUESTION_ID, SHARE_PIN_ACTION, roomLive, roomView } from '../views/room-view.js';

/** @returns {import('../router.js').Screen} */
export function createRoomScreen() {
  return {
    // null for a room this device does not lead: the router shows the Band screen
    load: ({ pin }) => getLedRoom(pin),

    show(root, /** @type {import('../../domain/led-room.js').LedRoom} */ room, navigation) {
      const followed = followLedRoom(room, (state, refusal) => {
        live = { ...live, state, refusal: refusal ?? live.refusal };
        questions.update(state);
        draw();
      });
      /** @type {import('../views/room-view.js').RoomLive} */
      let live = { room, state: followed.state, waiting: followed.state.waiting, refusal: null, canShare: canShareText(), copy: null };
      let copiedTimer;
      render(root, roomView({ ...live, now: new Date() }));
      window.scrollTo(0, 0);
      const place = /** @type {HTMLElement} */ (root.querySelector(`#${ROOM_LIVE_ID}`));

      function draw() {
        live = { ...live, waiting: questions.pending() };
        renderKeepingFocus(place, roomLive(live));
      }

      /** Every new action takes away the line about the refused one before it. */
      const send = (message) => {
        live = { ...live, refusal: null };
        return sendToLedRoom(room, message);
      };
      const questions = createRoomQuestions(/** @type {HTMLElement} */ (root.querySelector(`#${ROOM_QUESTION_ID}`)), {
        send,
        onAnswer: draw,
      });
      questions.update(live.state);

      const memberOf = (button) => live.state.members.find(({ id }) => id === button.getAttribute('data-item'));
      const share = async () => {
        const result = await shareText(inviteText(room));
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
          [SHARE_PIN_ACTION]: share,
          [ANSWER_ACTION]: questions.answerNow,
          [RIGHT_ACTION]: changeRight,
          [REMOVE_MEMBER_ACTION]: removeMember,
        }),
        onKeys(document, { Escape: navigation.close }),
        followed.stop,
        questions.stop,
        () => clearTimeout(copiedTimer),
      ];
      return () => stops.forEach((stop) => stop());
    },
  };
}

/**
 * Renders the live part again and gives the focus back to the same button, so somebody
 * who comes or goes never takes it from a keyboard or a screen reader.
 * @param {HTMLElement} place
 * @param {import('../html.js').SafeHtml} template
 */
function renderKeepingFocus(place, template) {
  const focused = place.contains(document.activeElement) ? document.activeElement : null;
  const key = (element) => `${element.getAttribute('data-action')} ${element.getAttribute('data-item')}`;
  const wanted = focused && key(focused);
  render(place, template);
  if (wanted === null) return;
  const same = [...place.querySelectorAll('[data-action]')].find((element) => key(element) === wanted);
  if (same instanceof HTMLElement) same.focus({ preventScroll: true });
}
