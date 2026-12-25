// The Songs screen (product spec songs.md, "Song list", "Search" and "Manage songs
// (M5)", Add and Delete; setlists.md, Navigation; import-export.md, The More menu): a
// sticky list top bar with the page header (the song count, the Add button and the More
// button, its menu next to it), the search field (T-150) and the row of tag chips
// (songs.md, Song tags, M203; components/tag-filter.js), the backup reminder when
// it is due (import-export.md, "Backup reminder"; M101), then the card list (T-152) or an empty
// state, and the tab bar. The count and the list sit in their own elements, so typing
// re-renders only them and the search field keeps its focus and cursor. The app version
// is filled in below the list once the service worker has answered. Each row is a link
// to the song's Song view (router.js). Keys are shown in the chosen chord notation
// (songs.md, Chord notation, M10). A pure view: state in, HTML out.

import { html } from '../html.js';
import { NEW_SONG_HASH } from '../routes.js';
import { t } from '../texts.js';
import { searchField } from '../components/search-field.js';
import { songRow } from '../components/song-row.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { EMPTY_QUERY, isFiltered } from '../../domain/song-search.js';
import { tagFilter } from '../components/tag-filter.js';
import { SONGS_MENU_ITEMS, moreButton, moreMenu } from '../components/menu.js';
import { tabBar } from '../components/tab-bar.js';
import { DEFAULT_CHORD_NOTATION } from '../../domain/chord-notation.js';

/** The place of the backup reminder in the screen (emptied when it goes away). */
export const BACKUP_REMINDER_ID = 'backup-reminder';

/**
 * The whole screen.
 * @param {{ songs: import('../../domain/songs.js').Song[], shown: import('../../domain/songs.js').Song[], query: import('../../domain/song-search.js').SongQuery, tags?: readonly import('../../domain/song-tags.js').LibraryTag[], version: string | null, notation?: import('../../domain/chord-notation.js').ChordNotation, reminder?: { due: boolean, days: number | null } }} state
 *   songs: all songs (for the count); shown: the songs that match the query, in list order;
 *   tags: the songbook's tags (libraryTags) for the filter row; none when not given;
 *   version: the app version once known, else null; notation: the Chord notation setting (As written when not given);
 *   reminder: the backup reminder (domain/backup-reminder.js), shown when due (none when not given)
 */
export function songsView({ songs, shown, query, tags = [], version, notation = DEFAULT_CHORD_NOTATION, reminder }) {
  return html`
    <div class="list-bar">
      <header class="page-header page-header--inline">
        <div class="page-header__text">
          <h1>${t('tabs.songs')}</h1>
          <p class="page-header__count" id="song-count">${songCount(songs, shown, query)}</p>
        </div>
        <div class="page-header__actions">
          <a class="add-button" href="${NEW_SONG_HASH}" aria-label="${t('songs.add')}" title="${t('songs.add')}">${PLUS_ICON}</a>
          ${moreButton()}
        </div>
      </header>
      ${searchField(query.text)}
      ${tagFilter(tags, query.tag)}
    </div>
    ${moreMenu(SONGS_MENU_ITEMS)}
    <div id="${BACKUP_REMINDER_ID}">${reminder?.due ? backupReminder(reminder.days) : ''}</div>
    <div id="song-list">${songList(songs, shown, notation, query, tags)}</div>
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
  return html`<section class="reminder-card" aria-label="${t('backup.label')}">
      <p class="reminder-card__title">${days === null ? t('backup.none') : t('backup.last', { count: days })}</p>
      <p class="reminder-card__text">${t('backup.why')}</p>
      <div class="reminder-card__buttons">
        <button class="pill-button pill-button--plain reminder-card__later" type="button" data-action="backup-later">${t('backup.later')}</button>
        <button class="pill-button pill-button--accent-outline" type="button" data-action="backup-now">${t('backup.now')}</button>
      </div>
    </section>`;
}

/**
 * The version line below the list (product spec install-offline.md, "Updates").
 * @param {string} version
 */
export function versionLine(version) {
  return html`<p class="version-line">${t('common.version', { version })}</p>`;
}

/**
 * The count line: all songs ("42 songs"), or while a search text or a tag filter is on
 * how many show of all ("3 of 42"; songs.md, Song list, T-150, and Song tags).
 * @param {import('../../domain/songs.js').Song[]} songs all songs
 * @param {import('../../domain/songs.js').Song[]} shown the songs that match the search
 * @param {import('../../domain/song-search.js').SongQuery} query
 */
export function songCount(songs, shown, query) {
  return isFiltered(query) ? t('songs.shownOfAll', { shown: shown.length, all: songs.length }) : t('common.songs', { count: songs.length });
}

// The empty songbook's icon: a music note, 40 px, the tab icon's lines (guidelines, Empty state).
const NOTE_ICON = html`<svg class="empty-state__icon" width="40" height="40" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>`;

/**
 * The card list of songs (T-152), or an empty state (songs.md, Search and Manage songs, T-150):
 * for an empty songbook (also while a search text is typed) "No songs yet" with Import
 * file and Add song; when no song matches the search, the text searched for and Clear
 * search. While searching, the rows mark where the text matches.
 * @param {import('../../domain/songs.js').Song[]} songs all songs
 * @param {import('../../domain/songs.js').Song[]} shown the songs that match the search
 * @param {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting; As written when not given
 * @param {import('../../domain/song-search.js').SongQuery} [query] the search; none when not given
 * @param {readonly import('../../domain/song-tags.js').LibraryTag[]} [tags] the songbook's tags (the name of the tag that is on); none when not given
 */
export function songList(songs, shown, notation = DEFAULT_CHORD_NOTATION, query = EMPTY_QUERY, tags = []) {
  if (songs.length === 0) {
    return html`<div class="empty-state empty-state--actions">
      ${NOTE_ICON}
      <p class="empty-state__title">${t('songs.empty.title')}</p>
      <p class="empty-state__text">${t('songs.empty.text')}</p>
      <div class="empty-state__buttons">
        <button class="pill-button pill-button--plain-outline" type="button" data-action="import-file">${t('menu.importFile')}</button>
        <a class="pill-button pill-button--accent" href="${NEW_SONG_HASH}">${t('songs.add')}</a>
      </div>
    </div>`;
  }
  if (shown.length === 0) {
    return html`<div class="empty-state empty-state--actions">
      <p class="empty-state__title">${noMatchTitle(query.text.trim(), tags.find(({ key }) => key === query.tag)?.tag ?? '')}</p>
      <p class="empty-state__text">${t('songs.noMatch.text')}</p>
      <div class="empty-state__buttons">
        <button class="pill-button pill-button--plain-outline" type="button" data-action="clear-search">${t('songs.noMatch.clear')}</button>
      </div>
    </div>`;
  }
  return html`<ul class="song-list card-list">${shown.map((song) => songRow(song, { query }, notation))}</ul>`;
}

/**
 * The title of the no-match state: the text, and the tag when one is on.
 * @param {string} text the search text without the spaces around it
 * @param {string} tagName the name of the tag that is on; '' for none
 */
function noMatchTitle(text, tagName) {
  return tagName === '' ? t('songs.noMatch.title', { text }) : t('songs.noMatch.titleInTag', { text, tag: tagName });
}
