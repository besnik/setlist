// The Songs screen (product spec songs.md, "Song list", "Search" and "Manage songs
// (M5)", Add and Delete; setlists.md, Navigation; import-export.md, The More menu):
// page header with the song count, the Add button and the More button (its menu
// next to the header), the backup reminder when it is due (import-export.md, "Backup
// reminder"; M101), the search field, then the list or an empty state, and the tab bar.
// The list sits in its own element, so typing re-renders only the list and the
// search field keeps its focus and cursor. The app version is filled in below the
// list once the service worker has answered. Each row is a link to the song's
// Song view (router.js). Keys are shown in the chosen chord notation (songs.md, Chord
// notation, M10). A pure view: state in, HTML out.

import { html } from '../html.js';
import { NEW_SONG_HASH } from '../routes.js';
import { searchField } from '../components/search-field.js';
import { songRow } from '../components/song-row.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { SONGS_MENU_ITEMS, moreButton, moreMenu } from '../components/menu.js';
import { tabBar } from '../components/tab-bar.js';
import { songCountLabel } from '../../domain/songs.js';
import { DEFAULT_CHORD_NOTATION } from '../../domain/chord-notation.js';
import { backupReminderTitle } from '../../domain/backup-reminder.js';

/** The place of the backup reminder in the screen (emptied when it goes away). */
export const BACKUP_REMINDER_ID = 'backup-reminder';

/**
 * The whole screen.
 * @param {{ songs: import('../../domain/songs.js').Song[], shown: import('../../domain/songs.js').Song[], query: import('../../domain/song-search.js').SongQuery, version: string | null, notation?: import('../../domain/chord-notation.js').ChordNotation, reminder?: { due: boolean, days: number | null } }} state
 *   songs: all songs (for the count); shown: the songs that match the query, in list order;
 *   version: the app version once known, else null; notation: the Chord notation setting (As written when not given);
 *   reminder: the backup reminder (domain/backup-reminder.js), shown when due (none when not given)
 */
export function songsView({ songs, shown, query, version, notation = DEFAULT_CHORD_NOTATION, reminder }) {
  return html`
    <header class="page-header">
      <div class="page-header__text">
        <h1>Songs</h1>
        <p class="page-header__count">${songCountLabel(songs.length)}</p>
      </div>
      <div class="page-header__actions">
        <a class="add-button" href="${NEW_SONG_HASH}" aria-label="Add song" title="Add song">${PLUS_ICON}</a>
        ${moreButton()}
      </div>
    </header>
    ${moreMenu(SONGS_MENU_ITEMS)}
    <div id="${BACKUP_REMINDER_ID}">${reminder?.due ? backupReminder(reminder.days) : ''}</div>
    ${searchField(query.text)}
    <div id="song-list">${songList(songs, shown, notation)}</div>
    <div id="app-version">${version ? versionLine(version) : ''}</div>
    ${tabBar('songs')}
  `;
}

/**
 * The backup reminder card: how long ago the last backup was, a line why, Not now and
 * Back up (design guidelines, "Reminder card").
 * @param {number | null} days whole days since the last backup; null when none
 */
export function backupReminder(days) {
  return html`<section class="reminder-card" aria-label="Backup reminder">
      <p class="reminder-card__title">${backupReminderTitle(days)}</p>
      <p class="reminder-card__text">Back up to keep a copy of your songs off this device.</p>
      <div class="reminder-card__buttons">
        <button class="pill-button pill-button--plain reminder-card__later" type="button" data-action="backup-later">Not now</button>
        <button class="pill-button pill-button--accent-outline" type="button" data-action="backup-now">Back up</button>
      </div>
    </section>`;
}

/**
 * The version line below the list (product spec install-offline.md, "Updates").
 * @param {string} version
 */
export function versionLine(version) {
  return html`<p class="version-line">Version ${version}</p>`;
}

/**
 * The list of songs, or the empty state: "No songs yet" for an empty songbook (also
 * while a search text is typed), "No songs found." when no song matches the search.
 * @param {import('../../domain/songs.js').Song[]} songs all songs
 * @param {import('../../domain/songs.js').Song[]} shown the songs that match the search
 * @param {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting; As written when not given
 */
export function songList(songs, shown, notation = DEFAULT_CHORD_NOTATION) {
  if (songs.length === 0) return html`<p class="empty-state">No songs yet. Tap + to add one.</p>`;
  if (shown.length === 0) return html`<p class="empty-state">No songs found.</p>`;
  return html`<ul class="song-list">${shown.map((song) => songRow(song, {}, notation))}</ul>`;
}
