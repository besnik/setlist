// The Songs screen (product spec songs.md, "Song list" and "Search"; setlists.md,
// Navigation): loads the songs, shows the list and filters it as the user types; the
// tab bar and the keys of Back switch to the other tabs (ui/tabs.js), the keys mark a shown
// song to open (ui/list-keys.js, keyboard-and-pedal.md), starting at the one opened last
// (setLast) until the search changes, the More menu (and the empty
// songbook's Import file) imports a file and backs up the songbook
// (ui/library-actions.js; after an import the screen loads again). The backup reminder
// (import-export.md, "Backup reminder"; M101) is worked out from the stored backup
// state and the device's clock each time the screen loads (domain/backup-reminder.js);
// Not now saves the snooze and Back up sends the backup, and both, like a backup from
// the More menu, take the card away. A tap on a tag chip turns the tag filter on or off
// (songs.md, Song tags, M203; components/tag-filter.js); a tag that no song has any more
// is off when the screen shows. It keeps its state in memory while the app is open
// — the search text, the tag that is on, the scroll position (restored when the screen
// shows again; forget() drops them, after Reset data) and the app version shown below the list. The
// key chips follow the Chord notation setting (songs.md, M10), read each time the
// screen loads. Damaged stored songs the repository left out are logged as a count,
// without their content.

import { getBackupState, getChordNotation, setBackupSnoozed } from '../../data/settings-repository.js';
import { backupReminder } from '../../domain/backup-reminder.js';
import { listSongs } from '../../data/song-repository.js';
import { EMPTY_QUERY, searchSongs, toggleTag } from '../../domain/song-search.js';
import { libraryTags } from '../../domain/song-tags.js';
import { sortSongs } from '../../domain/songs.js';
import { closeDialogs } from '../dialogs.js';
import { delegate } from '../events.js';
import { html, render } from '../html.js';
import { importFile } from '../import-flow.js';
import { backUpEverything, moreMenuActions } from '../library-actions.js';
import { marksStartRow, startListKeys } from '../list-keys.js';
import { log } from '../log.js';
import { songHash } from '../routes.js';
import { markTagOn } from '../tag-chips.js';
import { tabActions, tabCommands } from '../tabs.js';
import { BACKUP_REMINDER_ID, songCount, songList, songsView, versionLine } from '../views/songs-view.js';

/** @returns {import('../router.js').Screen & { setVersion: (version: string | null) => void, forget: () => void, setLast: (songId: string) => void, filterBy: (tagKey: string) => void }} */
export function createSongsScreen() {
  /** @type {import('../../domain/song-search.js').SongQuery} */
  let query = EMPTY_QUERY;
  let scroll = 0;
  /** @type {string | null} */
  let lastId = null; // the song opened last since the app was started; null once the user changed the search
  let version = null;

  return {
    async load() {
      const [{ songs, skipped }, notation, backup] = await Promise.all([listSongs(), getChordNotation(), getBackupState()]);
      if (skipped > 0) log.warn(`Damaged songs in storage left out: ${skipped}`);
      return { songs: sortSongs(songs), notation, reminder: backupReminder(backup, Date.now()) };
    },

    show(root, { songs, notation, reminder }, navigation) {
      const tags = libraryTags(songs);
      // The tag that is on is off when no song has it any more (deleted, edited, synced).
      if (!tags.some(({ key }) => key === query.tag)) query = { ...query, tag: '' };
      render(root, songsView({ songs, shown: searchSongs(songs, query), query, tags, version, notation, reminder }));
      // Takes the backup reminder away; the focus, when it was in the card, goes to the search field.
      const hideReminder = () => {
        const place = root.querySelector(`#${BACKUP_REMINDER_ID}`);
        if (!place) return;
        const hadFocus = place.contains(document.activeElement);
        render(place, html``);
        if (hadFocus) /** @type {HTMLElement | null} */ (root.querySelector('.search-field'))?.focus();
      };
      window.scrollTo(0, scroll);
      // Typing or a tag re-renders only the count and the list (and marks the chip that is
      // on), so the search field keeps its focus and cursor and the tag row its scroll.
      const changeQuery = (/** @type {import('../../domain/song-search.js').SongQuery} */ changed) => {
        query = changed;
        lastId = null;
        const shown = searchSongs(songs, query);
        render(root.querySelector('#song-count'), html`${songCount(songs, shown, query)}`);
        render(root.querySelector('#song-list'), songList(songs, shown, notation, query, tags));
        markTagOn(root, query.tag);
      };
      const stops = [
        delegate(root, 'input', {
          search: (event, input) => {
            changeQuery({ ...query, text: input.value });
          },
        }),
        delegate(root, 'click', {
          ...tabActions(navigation),
          ...moreMenuActions(navigation, { onBackedUp: hideReminder }),
          'tag-filter': (_event, chip) => {
            changeQuery(toggleTag(query, /** @type {HTMLElement} */ (chip).dataset.item ?? ''));
          },
          // The empty states (songs.md, T-150): Import file as in the More menu; Clear
          // search empties the field, turns the tag filter off and puts the focus in the field.
          'import-file': (_event, button) => importFile(/** @type {HTMLElement} */ (button), navigation),
          'clear-search': () => {
            const field = /** @type {HTMLInputElement | null} */ (root.querySelector('.search-field'));
            if (field) field.value = '';
            changeQuery(EMPTY_QUERY);
            field?.focus();
          },
          'backup-later': async () => {
            hideReminder();
            await setBackupSnoozed();
          },
          'backup-now': async (_event, button) => {
            if (await backUpEverything(/** @type {HTMLElement} */ (button))) hideReminder();
          },
        }),
        startListKeys(root, {
          rows: '.song-row',
          startHref: () => lastId && songHash(lastId),
          markNow: marksStartRow(navigation),
          ...tabCommands(navigation),
        }),
      ];
      return () => {
        scroll = window.scrollY;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },

    /** Forgets the kept search text, tag, scroll position and last song (Reset data): an empty search, at the top. */
    forget() {
      query = EMPTY_QUERY;
      scroll = 0;
      lastId = null;
    },

    /** Tells which song was opened last: the keys start at it. */
    setLast(songId) {
      lastId = songId;
    },

    /** Turns the tag filter on with an empty search text, at the top (a tap on a tag in the Song view). */
    filterBy(key) {
      query = { ...EMPTY_QUERY, tag: key };
      scroll = 0;
      lastId = null;
    },

    /** Shows the app version below the list once the service worker has answered. */
    setVersion(found) {
      version = found;
      const line = document.getElementById('app-version'); // only while this screen is shown
      if (version && line) render(line, versionLine(version));
    },
  };
}
