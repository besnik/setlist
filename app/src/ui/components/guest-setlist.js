// The guest setlist in the Live room card of the Band screen (live-room.md, Band tab, "a
// guest setlist after the room"; look from T-218): its name, the room it came from and
// when, Play (Continue when play mode left a place in it, as on the Setlist screen) and
// Remove with its question. Pure: state in, HTML out. The names come from other people:
// html escapes them as every value.

import { dayAndTime } from '../../domain/day-time.js';
import { html } from '../html.js';
import { playGuestHash } from '../routes.js';
import { dialog } from './dialog.js';
import { PLAY_ICON } from './play-icon.js';

/** The action of Remove and its question. */
export const REMOVE_GUEST_ACTION = 'remove-guest-setlist';
export const REMOVE_GUEST_DIALOG_ID = 'remove-guest-setlist-dialog';

/**
 * @param {{ guest: import('../../domain/guest-setlist.js').GuestSetlist, continueId: string | null, now: Date }} state
 *   continueId: the song to continue with (domain/resume.js), or null
 */
export function guestSetlistBlock({ guest, continueId, now }) {
  return html`<div class="band-room">
        <h3 class="band-room__name">${guest.setlist.name}</h3>
        <p class="band-room__state">From the room ${guest.roomName}, ${dayAndTime(guest.receivedAt, now)}</p>
        <div class="band-card__buttons">
          <a class="pill-button pill-button--accent" href="${playGuestHash(continueId ?? guest.songs[0].id)}">${PLAY_ICON}${continueId ? 'Continue' : 'Play'}</a>
          <button class="pill-button pill-button--plain-outline" type="button" data-action="${REMOVE_GUEST_ACTION}" aria-haspopup="dialog">Remove</button>
        </div>
      </div>`;
}

/** @param {import('../../domain/guest-setlist.js').GuestSetlist} guest */
export function removeGuestQuestion(guest) {
  return dialog({
    id: REMOVE_GUEST_DIALOG_ID,
    title: `Remove “${guest.setlist.name}”?`,
    content: html`<p>The setlist from the room and its songs will be removed from this device. Your library stays as it is.</p>`,
    buttons: [
      { label: 'Cancel', value: 'cancel' },
      { label: 'Remove', value: 'remove', variant: 'danger' },
    ],
  });
}
