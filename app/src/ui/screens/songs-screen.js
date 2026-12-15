// The Songs screen (product spec songs.md, "Song list" and "Search"; setlists.md,
// Navigation): loads the songs, shows the list and filters it as the user types; the
// tab bar switches to the Setlists screen (ui/tabs.js), the More menu (and the empty
// songbook's Import file) imports a file and backs up the songbook
// (ui/library-actions.js; after an import the screen loads again). The backup reminder
// (import-export.md, "Backup reminder"; M101) is worked out from the stored backup
// state and the device's clock each time the screen loads (domain/backup-reminder.js);
// Not now saves the snooze and Back up sends the backup, and both, like a backup from
// the More menu, take the card away. It keeps its state in memory while the app is open
// — the search text, the scroll position (restored when the screen shows again;
// forget() drops both, after Reset data) and the app version shown below the list. The
// key chips follow the Chord notation setting (songs.md, M10), read each time the
// screen loads. Damaged stored songs the repository left out are logged as a count,
// without their content.

import { getBackupState, getChordNotation, setBackupSnoozed } from '../../data/settings-repository.js';
import { backupReminder } from '../../domain/backup-reminder.js';
import { listSongs } from '../../data/song-repository.js';
import { EMPTY_QUERY, searchSongs } from '../../domain/song-search.js';
import { sortSongs } from '../../domain/songs.js';
import { closeDialogs } from '../dialogs.js';
import { delegate } from '../events.js';
import { html, render } from '../html.js';
import { importFile } from '../import-flow.js';
import { backUpEverything, moreMenuActions } from '../library-actions.js';
import { log } from '../log.js';
import { tabActions } from '../tabs.js';
import { BACKUP_REMINDER_ID, songCount, songList, songsView, versionLine } from '../views/songs-view.js';

/** @returns {import('../router.js').Screen & { setVersion: (version: string | null) => void, forget: () => void }} */
export function createSongsScreen() {
  /** @type {import('../../domain/song-search.js').SongQuery} */
  let query = EMPTY_QUERY;
  let scroll = 0;
  let version = null;

  return {
    async load() {
      const [{ songs, skipped }, notation, backup] = await Promise.all([listSongs(), getChordNotation(), getBackupState()]);
      if (skipped > 0) log.warn(`Damaged songs in storage left out: ${skipped}`);
      return { songs: sortSongs(songs), notation, reminder: backupReminder(backup, Date.now()) };
    },

    show(root, { songs, notation, reminder }, navigation) {
      render(root, songsView({ songs, shown: searchSongs(songs, query), query, version, notation, reminder }));
      // Takes the backup reminder away; the focus, when it was in the card, goes to the search field.
      const hideReminder = () => {
        const place = root.querySelector(`#${BACKUP_REMINDER_ID}`);
        if (!place) return;
        const hadFocus = place.contains(document.activeElement);
        render(place, html``);
        if (hadFocus) /** @type {HTMLElement | null} */ (root.querySelector('.search-field'))?.focus();
      };
      window.scrollTo(0, scroll);
      // Typing re-renders only the count and the list, so the search field keeps its focus and cursor.
      const showSearch = () => {
        const shown = searchSongs(songs, query);
        render(root.querySelector('#song-count'), html`${songCount(songs, shown, query)}`);
        render(root.querySelector('#song-list'), songList(songs, shown, notation, query));
      };
      const stops = [
        delegate(root, 'input', {
          search: (event, input) => {
            query = { ...query, text: input.value };
            showSearch();
          },
        }),
        delegate(root, 'click', {
          ...tabActions(navigation),
          ...moreMenuActions(navigation, { onBackedUp: hideReminder }),
          // The empty states (songs.md, T-150): Import file as in the More menu; Clear
          // search empties the field and puts the focus in it.
          'import-file': (_event, button) => importFile(/** @type {HTMLElement} */ (button), navigation),
          'clear-search': () => {
            const field = /** @type {HTMLInputElement | null} */ (root.querySelector('.search-field'));
            query = { ...query, text: '' };
            if (field) field.value = '';
            showSearch();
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
      ];
      return () => {
        scroll = window.scrollY;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },

    /** Forgets the kept search text and scroll position (Reset data): an empty search, at the top. */
    forget() {
      query = EMPTY_QUERY;
      scroll = 0;
    },

    /** Shows the app version below the list once the service worker has answered. */
    setVersion(found) {
      version = found;
      const line = document.getElementById('app-version'); // only while this screen is shown
      if (version && line) render(line, versionLine(version));
    },
  };
}
