// The Settings screen (product spec settings.md, "Settings screen" and "Reset data"):
// opened from the More menu of the Songs and the Setlists screen. It loads the device's
// preferences it shows. Chord notation (Chords, M10) is saved as soon as a value is
// chosen (setChordNotation); every screen shown after it reads it (T-088). Show videos
// in play mode (Play mode, T-095) is saved as soon as the box is changed
// (setPlayVideo); play mode reads it each time a setlist is played. Theme (M101) is
// saved and put on the page as soon as a value is chosen (setTheme, applyTheme): the
// whole app takes the new colors at once. Accent colour (T-154) the same way
// (setAccent, applyAccent).
// Language (M310) opens the dialog with the languages; a choice is saved, the texts are
// switched (chooseLanguage) and this screen is drawn again in its place: the same scroll
// position, the focus on the row, the Sync card moved over as it is, so what it waits for
// goes on. Not possible while a sync runs.
// The back button and Escape close it: back in the history when it was opened from
// the Songs or the Setlists screen (that screen then shows its search text and scroll
// position as they were), else the Songs screen in place of this address, so the app
// never leaves to the previous website. The browser's Back needs no code.
//
// Reset data… asks first. Reset resets the stored songs and setlists
// (resetLibrary); only when that is saved does it forget play mode's places
// (forgetResumes), the state of the backup reminder (forgetBackupState: no backup, no
// change; import-export.md) and the list screens' search text and scroll position (onReset),
// then show the Songs screen: back when it was opened from there (its entry loads the
// fresh data, no new history entry), else in place of this address. When the reset
// cannot be saved, nothing is forgotten and a message shows; the screen stays.
//
// The Live room section (T-220, live-room.md): the nickname is saved while it is typed;
// Enter key asks for the band access key (ui/band-key-flow.js), Remove asks first.
//
// The Sync section (M104, sync.md) is ui/sync-flow.js on its card: it continues the
// connect or the sync a sign-in left for. The reset question says that the device is
// also disconnected when a cloud is connected, and a saved reset forgets the
// connection (sync-connection.js, data/sync) with the rest (the sync base is cleared with the songs).
// Reset data… does nothing while a sync runs (its card shows Syncing…).

import { resetLibrary } from '../../data/library-repository.js';
import { STORAGE_FAILURES } from '../../data/database.js';
import {
  forgetBackupState, forgetResumes, getAccent, getBandKey, getChordNotation, getNickname, getPlayVideo, getTheme,
  setAccent, setBandKey, setChordNotation, setNickname, setPlayVideo, setTheme,
} from '../../data/settings-repository.js';
import { askBandKey } from '../band-key-flow.js';
import {
  BAND_KEY_ROW_ID, ENTER_KEY_ACTION, NICKNAME_ACTION, REMOVE_KEY_ACTION, REMOVE_KEY_DIALOG_ID, bandKeyRow,
} from '../components/live-room-section.js';
import { LANGUAGE_DIALOG_ID, LANGUAGE_ROW_ID, NO_LANGUAGE, OPEN_LANGUAGES_ACTION } from '../components/language-section.js';
import { answerDialog, closeDialogs, openDialog } from '../dialogs.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { chooseLanguage, languageSetting } from '../language.js';
import { applyAccent, applyTheme } from '../theme.js';
import { startSyncFlow, syncCard } from '../sync-flow.js';
import { getGuestSetlist, removeGuestSetlist } from '../../data/guest-setlist-repository.js';
import { forgetMemberRoom } from '../../data/member-room-repository.js';
import { leaveMemberRoom, memberRoomName } from '../../data/room/member-room-connection.js';
import { leaveLedRooms } from '../../data/room/led-room-connections.js';
import { forgetSyncConnection, isSyncConnected } from '../../data/sync/sync-connection.js';
import { getSyncState } from '../../data/sync/sync-state.js';
import {
  ACCENT_ACTION, CHORD_NOTATION_ACTION, PLAY_VIDEO_ACTION, RESET_DIALOG_ID, RESET_FAILURE_DIALOG_ID, RESET_SYNC_LINE_ID, SYNC_CARD_ID, THEME_ACTION, settingsView,
} from '../views/settings-view.js';

/** Everything the screen shows, as stored now. */
async function loadSettings() {
  return {
    language: await languageSetting(),
    chordNotation: await getChordNotation(),
    playVideo: await getPlayVideo(),
    theme: await getTheme(),
    accent: await getAccent(),
    nickname: await getNickname(),
    bandKey: await getBandKey(),
    guest: await getGuestSetlist(),
    inRoom: memberRoomName() !== null,
    syncState: await getSyncState(),
  };
}

/**
 * @param {{ onReset?: () => void }} [options] onReset: called after a saved reset, e.g.
 *   so the list screens forget their search text and scroll position
 * @returns {import('../router.js').Screen}
 */
export function createSettingsScreen({ onReset = () => {} } = {}) {
  return {
    load: loadSettings,

    show(root, /** @type {Awaited<ReturnType<typeof loadSettings>>} */ settings, navigation) {
      const draw = (now) => render(root, settingsView({ ...now, sync: syncCard(now.syncState) }));
      draw(settings);
      window.scrollTo(0, 0);
      let shown = true;
      let resetting = false;

      const part = (id) => /** @type {HTMLDialogElement} */ (document.getElementById(id));
      const syncCardPlace = part(SYNC_CARD_ID);
      // No row while only one language is offered.
      const onBusy = (busy) => {
        const row = /** @type {HTMLButtonElement | null} */ (document.getElementById(LANGUAGE_ROW_ID));
        if (row === null) return;
        row.disabled = busy;
        if (busy) answerDialog(part(LANGUAGE_DIALOG_ID), NO_LANGUAGE);
      };
      const sync = startSyncFlow(syncCardPlace, settings.syncState, { onBusy });

      const openLanguages = async (_event, button) => {
        const choice = await openDialog(part(LANGUAGE_DIALOG_ID), button);
        if (choice === NO_LANGUAGE || !shown) return;
        await chooseLanguage(choice);
        const now = await loadSettings();
        if (!shown) return;
        const { scrollY } = window;
        closeDialogs(root); // one opened meanwhile: its question must not be left waiting
        draw(now);
        part(SYNC_CARD_ID).replaceWith(syncCardPlace);
        sync.redraw();
        window.scrollTo(0, scrollY);
        part(LANGUAGE_ROW_ID).focus({ preventScroll: true });
      };

      const reset = async (_event, button) => {
        if (resetting || sync.busy()) return;
        part(RESET_SYNC_LINE_ID).hidden = !(await isSyncConnected(location.origin));
        if (!shown) return;
        const choice = await openDialog(part(RESET_DIALOG_ID), button);
        if (choice !== 'reset' || !shown) return;
        resetting = true;
        try {
          await resetLibrary();
        } catch (error) {
          if (!STORAGE_FAILURES.has(error?.name)) throw error;
          if (shown) await openDialog(part(RESET_FAILURE_DIALOG_ID), button);
          return;
        } finally {
          resetting = false;
        }
        leaveLedRooms();
        leaveMemberRoom();
        forgetMemberRoom(); // also one that another tab joined
        await removeGuestSetlist(); // one that arrived during the reset
        await forgetResumes();
        await forgetBackupState();
        await forgetSyncConnection();
        onReset();
        if (!shown) return;
        navigation.closeGone();
      };

      // Shows the key as it is now; its new button takes the focus of the replaced one.
      const showKey = (key) => {
        if (!shown) return;
        render(part(BAND_KEY_ROW_ID), bandKeyRow(key));
        part(BAND_KEY_ROW_ID).querySelector('button').focus();
      };
      const enterKey = async (_event, button) => showKey(await askBandKey(button));
      const removeKey = async (_event, button) => {
        if (await openDialog(part(REMOVE_KEY_DIALOG_ID), button) !== 'remove') return;
        await setBandKey('');
        showKey('');
      };

      const stops = [
        delegate(root, 'click', { back: navigation.close, 'reset-data': reset, [OPEN_LANGUAGES_ACTION]: openLanguages, [ENTER_KEY_ACTION]: enterKey, [REMOVE_KEY_ACTION]: removeKey }),
        delegate(root, 'input', { [NICKNAME_ACTION]: (_event, field) => setNickname(field.value) }),
        delegate(root, 'change', {
          [CHORD_NOTATION_ACTION]: (_event, radio) => setChordNotation(radio.value),
          [PLAY_VIDEO_ACTION]: (_event, box) => setPlayVideo(box.checked),
          [THEME_ACTION]: (_event, radio) => {
            applyTheme(radio.value);
            return setTheme(radio.value);
          },
          [ACCENT_ACTION]: (_event, radio) => {
            applyAccent(radio.value);
            return setAccent(radio.value);
          },
        }),
        onKeys(document, { Escape: navigation.close }),
        sync.stop,
      ];
      return () => {
        shown = false;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },
  };
}
