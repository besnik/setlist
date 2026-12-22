// The questions of the leader's room screen, one at a time (live-room.md, *Letting people
// in*): each request to join opens by itself; Later puts off everybody who waits now, until
// Answer or somebody new asks; and Remove a member asks first, and requests wait for it.
//
// - After an answer the next request opens a moment later, so a double tap on Let in never
//   lets in the next person unseen.
// - A request that is gone (its device disconnected) closes its question.
// - An answer the room did not confirm is asked again once the connection is back: until
//   then the answered request is only hidden.

import { CAN_SWITCH_ID, MORE_WAITING_ID, moreWaiting, removeMemberDialog, requestDialog } from './components/room-dialogs.js';
import { closeDialogs, openDialog } from './dialogs.js';
import { render } from './html.js';
import { focusKeeper } from './keep-focus.js';

/** The pause between two questions, in milliseconds. */
export const NEXT_MS = 400;

/**
 * @param {HTMLElement} holder the empty place the questions are rendered into
 * @param {{ send: (message: { type: string, [field: string]: unknown }) => boolean, onAnswer: () => void }} room
 *   onAnswer: called when the requests to show changed by an answer
 */
export function createRoomQuestions(holder, { send, onAnswer }) {
  /** @type {{ id: string, nickname: string }[]} */
  let waiting = [];
  const later = new Set(); // ids of requests put off
  const answered = new Set(); // ids whose answer is on its way
  /** @type {string | null} the open question: a request's id or REMOVING */
  let asking = null;
  let stopped = false;
  let timer;
  const REMOVING = 'remove';

  const pending = () => waiting.filter(({ id }) => !answered.has(id));

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(next, delay);
  }

  /** Renders a question, opens it and resolves with the choice; null once stopped. */
  async function ask(id, template, opener) {
    asking = id;
    const back = focusKeeper(opener ?? document.activeElement);
    render(holder, template);
    const choice = await openDialog(/** @type {HTMLDialogElement} */ (holder.querySelector('dialog')), opener);
    asking = null;
    if (!stopped) back(); // the opener may have been rendered again meanwhile
    return stopped ? null : choice;
  }

  async function next() {
    if (stopped || asking !== null) return;
    const open = pending();
    const request = open.find(({ id }) => !later.has(id));
    if (!request) return;
    const choice = await ask(request.id, requestDialog(request, open.length - 1));
    if (choice === null) return;
    if (waiting.some(({ id }) => id === request.id)) answer(request.id, choice);
    schedule(NEXT_MS);
  }

  function answer(requestId, choice) {
    if (choice === 'later') pending().forEach(({ id }) => later.add(id));
    else {
      const canSwitch = /** @type {HTMLInputElement} */ (holder.querySelector(`#${CAN_SWITCH_ID}`)).checked;
      const sent = send(choice === 'let-in' ? { type: 'approve', requestId, canSwitch } : { type: 'reject', requestId });
      if (sent) answered.add(requestId);
    }
    onAnswer();
  }

  return {
    pending,

    /**
     * Who waits now; nobody while the device is offline.
     * @param {import('../data/room/led-room-connections.js').LedRoomState} state
     */
    update(state) {
      waiting = state.waiting;
      const ids = new Set(waiting.map(({ id }) => id));
      for (const id of answered) if (!ids.has(id)) answered.delete(id);
      // Offline nobody is listed, but who was put off is still put off when it is back.
      if (state.status === 'online') for (const id of later) if (!ids.has(id)) later.delete(id);
      if (state.status === 'ended' || (asking !== null && asking !== REMOVING && !ids.has(asking))) closeDialogs(holder);
      const more = holder.querySelector(`#${MORE_WAITING_ID}`);
      if (more) render(more, moreWaiting(pending().length - 1));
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
      if (await ask(REMOVING, removeMemberDialog(member), opener) === 'remove') send({ type: 'remove', memberId: member.id });
      schedule(NEXT_MS);
    },

    stop() {
      stopped = true;
      clearTimeout(timer);
      closeDialogs(holder);
    },
  };
}
