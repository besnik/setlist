// Start-up of the app: wires the layers together. The router shows the screen the
// address names (ui/router.js, ui/screens/); the service worker stores the app for
// offline use and tells its version (install-offline.md). Errors nothing else
// catches are logged (ui/log.js, ARCHITECTURE.md "Errors and logging") and a message
// tells the user (ui/error-notice.js). When a newer app version takes over the storage
// in another tab, a notice asks to reload (ui/update-notice.js); it takes the place of
// the error message. The chosen theme is applied before the first screen (ui/theme.js;
// theme-start.js has already done so for the first picture when it could run).
// The language is set before anything can show a text (ui/language.js).
// Before the router reads the address, the answer of a cloud's sign-in is taken out
// of it, and the app then opens on the Settings screen (ui/sync-sign-in.js, sync.md).

import { appVersion, registerServiceWorker } from './data/app-version.js';
import { onOutdated } from './data/database.js';
import { closeErrorNotice, showErrorNotice } from './ui/error-notice.js';
import { startLanguage } from './ui/language.js';
import { log, logUncaughtErrors } from './ui/log.js';
import { startRouter } from './ui/router.js';
import { finishSyncSignIn } from './ui/sync-sign-in.js';
import { createAboutScreen } from './ui/screens/about-screen.js';
import { createBandScreen } from './ui/screens/band-screen.js';
import { createExportSetlistsScreen } from './ui/screens/export-setlists-screen.js';
import { createExportSongsScreen } from './ui/screens/export-songs-screen.js';
import { createJoinScreen } from './ui/screens/join-screen.js';
import { createPlayScreen } from './ui/screens/play-screen.js';
import { createRoomScreen } from './ui/screens/room-screen.js';
import { createSetlistEditScreen } from './ui/screens/setlist-edit-screen.js';
import { createSetlistScreen } from './ui/screens/setlist-screen.js';
import { createSetlistsScreen } from './ui/screens/setlists-screen.js';
import { createSettingsScreen } from './ui/screens/settings-screen.js';
import { createSongFormScreen } from './ui/screens/song-form-screen.js';
import { createSongPickerScreen } from './ui/screens/song-picker-screen.js';
import { createSongScreen } from './ui/screens/song-screen.js';
import { createSongsScreen } from './ui/screens/songs-screen.js';
import { createStartRoomScreen } from './ui/screens/start-room-screen.js';
import { startTheme } from './ui/theme.js';
import { showUpdateNotice } from './ui/update-notice.js';

logUncaughtErrors(showErrorNotice);
// A newer app version opened the storage in another tab: ask the user to reload.
onOutdated(() => {
  closeErrorNotice();
  showUpdateNotice();
});

await startLanguage();
await finishSyncSignIn();
await startTheme();

const songsScreen = createSongsScreen();
const setlistsScreen = createSetlistsScreen();
const songFormScreen = createSongFormScreen();
const playScreen = createPlayScreen({ onPlay: setlistsScreen.setLast });
await startRouter(document.getElementById('app'), {
  songs: songsScreen,
  song: createSongScreen({ filterSongsBy: songsScreen.filterBy, onOpen: songsScreen.setLast }),
  'new-song': songFormScreen,
  'edit-song': songFormScreen,
  setlists: setlistsScreen,
  band: createBandScreen(),
  'start-room': createStartRoomScreen(),
  room: createRoomScreen(),
  join: createJoinScreen(),
  setlist: createSetlistScreen({ onOpen: setlistsScreen.setLast }),
  'edit-setlist': createSetlistEditScreen(),
  'choose-songs': createSongPickerScreen(),
  'play-setlist': playScreen,
  'play-guest': playScreen,
  'play-room': playScreen,
  'export-songs': createExportSongsScreen(),
  'export-setlists': createExportSetlistsScreen(),
  // After Reset data the list screens forget their search text and scroll position.
  settings: createSettingsScreen({ onReset: () => { songsScreen.forget(); setlistsScreen.forget(); } }),
  about: createAboutScreen(),
});

// After the first screen, so neither delays it. A failure here never breaks the app:
// without a worker it only does not work offline.
registerServiceWorker().catch((error) => log.warn('Service worker not registered', error));
appVersion().then((version) => {
  songsScreen.setVersion(version);
  log.info(`Started, version ${version ?? 'unknown (no service worker)'}`);
});
