// The Band screen (product spec live-room.md, Band tab, M300): the page header and the
// Live room card — a line of what a live room is, or the rooms this device leads
// (components/led-rooms.js, T-222) and the guest setlist after a room
// (components/guest-setlist.js, T-221), Join a room and Start a room, and
// while the device is offline the line that joining and starting need the internet.
// Start a room asks for the band access key when none is kept (components/band-key-dialog.js,
// T-220); joining comes with T-223, and until then the Band tab is hidden (components/tab-bar.js). A pure view: state in, HTML out.

import { roomLine } from '../../domain/room-messages.js';
import { html } from '../html.js';
import { bandKeyDialog } from '../components/band-key-dialog.js';
import { guestSetlistBlock, removeGuestQuestion } from '../components/guest-setlist.js';
import { LED_ROOMS_ID, ledRoomBlocks } from '../components/led-rooms.js';
import { tabBar } from '../components/tab-bar.js';

/** The place of the offline line in the card (empty while online). */
export const BAND_OFFLINE_ID = 'band-offline';

// The card's icon: a live signal, 22 px (live-room.md, UX and visual design).
const LIVE_ICON = html`<svg class="band-card__icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M8 16a5.7 5.7 0 0 1 0-8M16 8a5.7 5.7 0 0 1 0 8M5 19a9.9 9.9 0 0 1 0-14M19 5a9.9 9.9 0 0 1 0 14"/></svg>`;

/** The action of Start a room. */
export const START_ROOM_ACTION = 'start-room';

/**
 * The whole screen.
 * @param {{ online: boolean, guest: import('../../domain/guest-setlist.js').GuestSetlist | null, continueId: string | null, now: Date, rooms: Parameters<typeof ledRoomBlocks>[0] }} state
 *   guest: the guest setlist kept on the device; continueId: its song to continue with;
 *   rooms: the rooms this device leads
 */
export function bandView({ online, guest, continueId, now, rooms }) {
  return html`
    <div class="list-bar">
      <header class="page-header page-header--inline">
        <div class="page-header__text">
          <h1>Band</h1>
        </div>
      </header>
    </div>
    <section class="band-card" aria-labelledby="live-room-heading">
      <h2 class="band-card__heading" id="live-room-heading">${LIVE_ICON}Live room</h2>
      <div id="${LED_ROOMS_ID}">${ledRoomBlocks(rooms)}</div>
      ${guest && guestSetlistBlock({ guest, continueId, now })}
      ${!guest && rooms.length === 0 && html`<p class="band-card__text">Play one setlist together. When the leader changes the song, everyone follows.</p>`}
      <div class="band-card__buttons">
        <button class="pill-button pill-button--${rooms.length > 0 ? 'plain-outline' : 'accent'}" type="button">Join a room</button>
        <button class="pill-button pill-button--plain-outline" type="button" data-action="${START_ROOM_ACTION}">Start a room</button>
      </div>
      <div id="${BAND_OFFLINE_ID}" role="status">${offlineLine(online)}</div>
    </section>
    ${bandKeyDialog({ confirm: 'Continue' })}
    ${guest && removeGuestQuestion(guest)}
    ${tabBar('band')}
  `;
}

/**
 * The line shown while the device is offline; nothing while online.
 * @param {boolean} online
 */
export function offlineLine(online) {
  return online ? html`` : html`<p class="warn-line">${roomLine('offline')}</p>`;
}
