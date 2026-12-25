// The guest setlist after a room, a card of its own on the Band screen (live-room.md, Band
// tab, "a guest setlist after the room"; look from T-223): what it is, its name, the room it
// came from and when, Play (Continue when play mode left a place in it, as on the Setlist
// screen), Save to my library (T-226) and, quiet below them, Remove with its question. Pure: state in, HTML out. The names come from other
// people: html escapes them as every value.

import { dayAndTime } from '../../domain/day-time.js';
import { html } from '../html.js';
import { dialog } from './dialog.js';
import { playGuestLink } from './member-room.js';
import { t } from '../texts.js';

/** The actions of Save to my library and Remove. */
export const SAVE_GUEST_ACTION = 'save-guest-setlist';
export const REMOVE_GUEST_ACTION = 'remove-guest-setlist';

/**
 * @param {{ guest: import('../../domain/guest-setlist.js').GuestSetlist, continueId: string | null, now: Date }} state
 *   continueId: the song to continue with (domain/resume.js), or null
 */
export function guestSetlistCard({ guest, continueId, now }) {
  return html`<section class="band-card" aria-labelledby="guest-setlist-heading">
        <h2 class="band-card__heading" id="guest-setlist-heading">Setlist from your last room</h2>
        <p class="band-card__text">The leader shared this setlist with you. It stays on this device and plays offline, until you remove it or join another room.</p>
        <h3 class="band-room__name">${guest.setlist.name}</h3>
        <p class="band-room__state">From the room ${guest.roomName}, ${dayAndTime(guest.receivedAt, now)}</p>
        <div class="band-card__buttons">
          ${playGuestLink({ guest, continueId }, 'pill-button--plain-outline')}
          <button class="pill-button pill-button--plain-outline" type="button" data-action="${SAVE_GUEST_ACTION}">Save to my library</button>
        </div>
        <button class="band-card__quiet" type="button" data-action="${REMOVE_GUEST_ACTION}" aria-haspopup="dialog">Remove</button>
      </section>`;
}

/** @param {import('../../domain/guest-setlist.js').GuestSetlist} guest */
export function removeGuestQuestion(guest) {
  return dialog({
    id: 'remove-guest-setlist-dialog',
    title: `Remove “${guest.setlist.name}”?`,
    content: html`<p>The setlist from the room and its songs will be removed from this device. Your library stays as it is.</p>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: 'Remove', value: 'remove', variant: 'danger' },
    ],
  });
}
