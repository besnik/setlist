// The questions of the leader's room screen, one at a time (live-room.md, *Letting people
// in*): each request to join opens by itself; Later puts off everybody who waits now, until
// Answer or somebody new asks; and Remove a member and End room ask first, and requests wait
// for them.
//
// - After an answer the next request opens a moment later, so a double tap on Let in never
//   lets in the next person unseen.
// - A request that is gone (its device disconnected) closes its question.
// - An answered request is no longer among those that wait; when the room did not confirm the
//   answer, it waits again once the connection is back (data/room/led-room-connections.js).

import { CAN_SWITCH_ID, MORE_WAITING_ID, endRoomDialog, moreWaiting, removeMemberDialog, requestDialog } from './components/room-dialogs.js';
import { closeDialogs } from './dialogs.js';
import { render } from './html.js';
import { askLive } from './live-question.js';

/** The pause between two questions, in milliseconds. */
export const NEXT_MS = 400;

/**
 * @param {HTMLElement} holder the empty place the questions are rendered into
 * @param {{ answer: (answer: Parameters<typeof import('../data/room/led-room-connections.js').answerRequest>[1]) => unknown, remove: (memberId: string) => unknown, end: () => unknown }} room
 */
export function createRoomQuestions(holder, room) {
  /** @type {{ id: string, nickname: string }[]} */
  let waiting = [];
  const later = new Set(); // ids of requests put off
  /** @type {string | null} the open question: a request's id or CONFIRMING */
  let asking = null;
  let stopped = false;
  let timer;
  const CONFIRMING = 'confirm';

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(next, delay);
  }

  /** Renders a question, opens it and resolves with the choice; null once stopped. */
  async function ask(id, template, opener) {
    asking = id;
    const choice = await askLive(holder, template, opener);
    asking = null;
    return stopped ? null : choice;
  }

  async function next() {
    if (stopped || asking !== null) return;
    const request = waiting.find(({ id }) => !later.has(id));
    if (!request) return;
    const choice = await ask(request.id, requestDialog(request, waiting.length - 1));
    if (choice === null) return;
    if (waiting.some(({ id }) => id === request.id)) answer(request.id, choice);
    schedule(NEXT_MS);
  }

  function answer(requestId, choice) {
    if (choice === 'later') waiting.forEach(({ id }) => later.add(id));
    else {
      const canSwitch = /** @type {HTMLInputElement} */ (holder.querySelector(`#${CAN_SWITCH_ID}`)).checked;
      room.answer(choice === 'let-in' ? { type: 'approve', requestId, canSwitch } : { type: 'reject', requestId });
    }
  }

  return {
    /**
     * Who waits now; nobody while the device is offline.
     * @param {import('../data/room/led-room-connections.js').LedRoomState} state
     */
    update(state) {
      waiting = state.waiting;
      const ids = new Set(waiting.map(({ id }) => id));
      // Offline nobody is listed, but who was put off is still put off when it is back.
      if (state.status === 'online') for (const id of later) if (!ids.has(id)) later.delete(id);
      if (state.status === 'ended' || (asking !== null && asking !== CONFIRMING && !ids.has(asking))) closeDialogs(holder);
      const more = holder.querySelector(`#${MORE_WAITING_ID}`);
      if (more) render(more, moreWaiting(waiting.length - 1));
      if (asking === null) schedule(NEXT_MS);
    },

    /** Asks again about everybody who waits (the Answer button). */
    answerNow() {
      later.clear();
      schedule(0);
    },

    /** @param {{ id: string, nickname: string }} member @param {Element} opener */
    async remove(member, opener) {
      if (asking !== null) return;
      if (await ask(CONFIRMING, removeMemberDialog(member), opener) === 'remove') room.remove(member.id);
      schedule(NEXT_MS);
    },

    /** @param {Element} opener */
    async end(opener) {
      if (asking !== null) return;
      if (await ask(CONFIRMING, endRoomDialog(), opener) === 'end') room.end();
      schedule(NEXT_MS);
    },

    stop() {
      stopped = true;
      clearTimeout(timer);
      closeDialogs(holder);
    },
  };
}
