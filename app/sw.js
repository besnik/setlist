// Service worker of the app (product spec install-offline.md, "Offline" and
// "Updates"). A standalone classic script outside the layers: it imports nothing
// and nothing imports it; src/data/app-version.js registers it.
//
// - install: downloads every file of the app into a cache named after VERSION. If
//   any file fails, the install fails, so a partial update never becomes active
//   and the app keeps its current version (the browser tries again later).
// - fetch: answers the app's requests from this version's cache (cache-first);
//   the start page ('./' or './index.html') is answered with index.html. Requests
//   to other sites (sync with a cloud) are left to the browser.
// - activate: removes the caches of older versions. The browser activates a new
//   worker only when no page of the app is open (no skipWaiting), so a new version
//   is used from the next start and a performance is never interrupted.

// Change on every release: the browser installs a new worker only when this file
// changes, and the cache name keeps versions apart. Format: date of the change,
// YYYY.MM.DD (.2, .3 for more releases on one day).
const VERSION = '2026.12.18.10';
const CACHE = `setlist-${VERSION}`;

// Every published file of the app except this worker and documentation (README,
// licence texts), relative to this file. Missing a file here breaks offline use.
const FILES = [
  'index.html',
  'manifest.webmanifest',
  'src/main.js',
  'src/data/app-version.js',
  'src/data/database.js',
  'src/data/migrations.js',
  'src/data/library-repository.js',
  'src/data/sample-setlists.js',
  'src/data/sample-songs.js',
  'src/data/setlist-repository.js',
  'src/data/settings-repository.js',
  'src/data/song-repository.js',
  'src/data/sync/connectors.js',
  'src/data/sync/google-drive.js',
  'src/data/sync/sync-error.js',
  'src/data/sync/sync-run.js',
  'src/data/sync/sync-connection.js',
  'src/data/sync/sync-state.js',
  'src/domain/ai-prompt.js',
  'src/domain/chord-name.js',
  'src/domain/chord-notation.js',
  'src/domain/chordpro.js',
  'src/domain/columns.js',
  'src/domain/chords.js',
  'src/domain/export-file-names.js',
  'src/domain/feedback-mail.js',
  'src/domain/font-size.js',
  'src/domain/import-kind.js',
  'src/domain/import-plan.js',
  'src/domain/library-file-records.js',
  'src/domain/library-file.js',
  'src/domain/resume.js',
  'src/domain/accent.js',
  'src/domain/backup-reminder.js',
  'src/domain/change-time.js',
  'src/domain/setlists.js',
  'src/domain/song-autofill.js',
  'src/domain/theme.js',
  'src/domain/song-fields.js',
  'src/domain/song-header.js',
  'src/domain/song-search.js',
  'src/domain/song-tags.js',
  'src/domain/songs.js',
  'src/domain/sync-file.js',
  'src/domain/sync-merge.js',
  'src/domain/transpose.js',
  'src/domain/unreadable-chords.js',
  'src/domain/youtube.js',
  'src/ui/ai-prompt.js',
  'src/ui/clipboard.js',
  'src/ui/clipboard-paste.js',
  'src/ui/dialogs.js',
  'src/ui/events.js',
  'src/ui/full-screen.js',
  'src/ui/files.js',
  'src/ui/html.js',
  'src/ui/import-flow.js',
  'src/ui/library-actions.js',
  'src/ui/library-message.js',
  'src/ui/error-notice.js',
  'src/ui/log.js',
  'src/ui/menu.js',
  'src/ui/routes.js',
  'src/ui/router.js',
  'src/ui/song-draft.js',
  'src/ui/song-start.js',
  'src/ui/from-text-marks.js',
  'src/ui/tag-entry.js',
  'src/ui/tag-chips.js',
  'src/ui/stage.js',
  'src/ui/sync-conflicts.js',
  'src/ui/sync-flow.js',
  'src/ui/sync-sign-in.js',
  'src/ui/tabs.js',
  'src/ui/theme.js',
  'src/ui/transpose.js',
  'src/ui/unreadable.js',
  'src/ui/video.js',
  'src/ui/components/action-bar.js',
  'src/ui/components/ai-prompt-dialog.js',
  'src/ui/components/artist-name.js',
  'src/ui/components/back-button.js',
  'src/ui/components/checkbox-row.js',
  'src/ui/components/chordpro-sheet.js',
  'src/ui/components/dialog.js',
  'src/ui/components/help-button.js',
  'src/ui/components/import-message.js',
  'src/ui/components/key-chip.js',
  'src/ui/components/link-row.js',
  'src/ui/components/menu.js',
  'src/ui/components/failure-message.js',
  'src/ui/components/name-dialog.js',
  'src/ui/components/plain-sheet.js',
  'src/ui/components/play-bar.js',
  'src/ui/components/full-screen-toggle.js',
  'src/ui/components/play-icon.js',
  'src/ui/components/plus-icon.js',
  'src/ui/components/row-buttons.js',
  'src/ui/components/search-field.js',
  'src/ui/components/song-row.js',
  'src/ui/components/stage-bar.js',
  'src/ui/components/stage-button.js',
  'src/ui/components/stage-song.js',
  'src/ui/components/start-block.js',
  'src/ui/components/sync-conflicts.js',
  'src/ui/components/sync-section.js',
  'src/ui/components/tab-bar.js',
  'src/ui/components/tag-field.js',
  'src/ui/components/tag-filter.js',
  'src/ui/components/tag-row.js',
  'src/ui/components/transpose-panel.js',
  'src/ui/components/unreadable-panel.js',
  'src/ui/components/video-block.js',
  'src/ui/screens/about-screen.js',
  'src/ui/screens/export-setlists-screen.js',
  'src/ui/screens/export-songs-screen.js',
  'src/ui/screens/play-screen.js',
  'src/ui/screens/setlist-edit-screen.js',
  'src/ui/screens/setlist-screen.js',
  'src/ui/screens/setlists-screen.js',
  'src/ui/screens/settings-screen.js',
  'src/ui/screens/song-form-screen.js',
  'src/ui/screens/song-picker-screen.js',
  'src/ui/screens/song-screen.js',
  'src/ui/screens/songs-screen.js',
  'src/ui/views/about-view.js',
  'src/ui/views/export-setlists-view.js',
  'src/ui/views/export-songs-view.js',
  'src/ui/views/play-view.js',
  'src/ui/views/setlist-edit-view.js',
  'src/ui/views/setlist-view.js',
  'src/ui/views/setlists-view.js',
  'src/ui/views/settings-view.js',
  'src/ui/views/song-form-view.js',
  'src/ui/views/song-picker-view.js',
  'src/ui/views/song-view.js',
  'src/ui/views/songs-view.js',
  'src/ui/swipe.js',
  'src/ui/update-notice.js',
  'src/ui/wake-lock.js',
  'theme-start.js',
  'styles/about-screen.css',
  'styles/ai-prompt.css',
  'styles/base.css',
  'styles/components.css',
  'styles/export-setlists-screen.css',
  'styles/export-songs-screen.css',
  'styles/fonts.css',
  'styles/forms.css',
  'styles/lists.css',
  'styles/play-screen.css',
  'styles/print.css',
  'styles/setlist-edit-screen.css',
  'styles/setlist-screen.css',
  'styles/setlists-screen.css',
  'styles/settings-screen.css',
  'styles/song-form-screen.css',
  'styles/song-picker-screen.css',
  'styles/song-screen.css',
  'styles/songs-screen.css',
  'styles/stage.css',
  'styles/start-block.css',
  'styles/tag-field.css',
  'styles/tokens.css',
  'assets/fonts/bricolage-grotesque-700.woff2',
  'assets/fonts/dm-sans-400.woff2',
  'assets/fonts/dm-sans-600.woff2',
  'assets/fonts/jetbrains-mono-400.woff2',
  'assets/fonts/jetbrains-mono-700.woff2',
  'assets/icons/apple-touch-icon-180.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
];

const START_PAGES = new Set([new URL('./', self.location).href, new URL('index.html', self.location).href]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      // Download everything first and store only when all files arrived.
      // cache: 'reload' skips the HTTP cache, which could still hold the files of
      // the previous version and put them under this version's name.
      const responses = await Promise.all(
        FILES.map(async (file) => {
          const response = await fetch(new Request(file, { cache: 'reload' }));
          if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
          // Read the body now: unread bodies hold the browser's few connections
          // per server, and the remaining downloads would wait forever.
          const { status, statusText, headers } = response;
          return [file, new Response(await response.blob(), { status, statusText, headers })];
        }),
      );
      const cache = await caches.open(CACHE);
      await Promise.all(responses.map(([file, response]) => cache.put(file, response)));
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith('setlist-') && name !== CACHE).map((name) => caches.delete(name)));
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Requests to other sites (a cloud's API, sync.md) pass untouched: never from the cache.
  if (url.origin !== self.location.origin) return;
  url.search = ''; // e.g. './?sw' (see src/data/app-version.js) is the start page too
  const key = START_PAGES.has(url.href) ? 'index.html' : request;
  event.respondWith(
    (async () => {
      // Only this version's cache: a newer version waiting in its own cache must not mix in.
      const cached = await (await caches.open(CACHE)).match(key);
      return cached ?? fetch(request);
    })(),
  );
});

// The version line asks which version is running (src/data/app-version.js).
self.addEventListener('message', (event) => {
  if (event.data === 'version') event.ports[0]?.postMessage(VERSION);
});
