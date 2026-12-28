// Service worker of the app (product spec install-offline.md, "Offline" and
// "Updates"). A standalone classic script outside the layers: it imports nothing
// and nothing imports it; src/data/app-version.js registers it.
//
// - install: downloads every file of the app into a cache named after VERSION. If
//   any file fails, the install fails, so a partial update never becomes active
//   and the app keeps its current version (the browser tries again later).
// - fetch: answers the app's requests from this version's cache (cache-first).
//   A page (an .html file of FILES) is found at every form of its address, by the
//   rule of the host (Cloudflare): see pageOf. Requests to other sites (sync with a
//   cloud) are left to the browser.
// - activate: removes the caches of older versions. The browser activates a new
//   worker only when no page of the app is open (no skipWaiting), so a new version
//   is used from the next start and a performance is never interrupted.

// Change on every release: the browser installs a new worker only when this file
// changes, and the cache name keeps versions apart. Format: date of the change,
// YYYY.MM.DD (.2, .3 for more releases on one day).
const VERSION = '2026.12.28.6';
const CACHE = `setlist-${VERSION}`;

// Every published file of the app except this worker and documentation (README,
// licence texts), relative to this file. Missing a file here breaks offline use.
const FILES = [
  'index.html',
  'guide/index.html',
  'guide/sk.html',
  'guide/cs.html',
  'guide/de.html',
  'guide/guide.css',
  'terms/index.html',
  'terms/sk.html',
  'terms/cs.html',
  'terms/de.html',
  'manifest.webmanifest',
  'src/main.js',
  'src/data/app-version.js',
  'src/data/database.js',
  'src/data/migrations.js',
  'src/data/library-repository.js',
  'src/data/sample-setlists.js',
  'src/data/sample-songs.js',
  'src/data/guest-setlist-repository.js',
  'src/data/led-rooms-repository.js',
  'src/data/member-room-repository.js',
  'src/data/setlist-repository.js',
  'src/data/settings-repository.js',
  'src/data/song-repository.js',
  'src/data/room/led-room-connections.js',
  'src/data/room/member-room-connection.js',
  'src/data/room/room-client.js',
  'src/data/room/room-connection.js',
  'src/data/room/room-error.js',
  'src/data/room/room-packing.js',
  'src/data/sync/connectors.js',
  'src/data/sync/google-drive.js',
  'src/data/sync/sync-error.js',
  'src/data/sync/sync-run.js',
  'src/data/sync/sync-connection.js',
  'src/data/sync/sync-state.js',
  'src/domain/ai-prompt.js',
  'src/domain/band-key.js',
  'src/domain/chord-name.js',
  'src/domain/chord-notation.js',
  'src/domain/chordpro.js',
  'src/domain/columns.js',
  'src/domain/chords.js',
  'src/domain/export-file-names.js',
  'src/domain/feedback-mail.js',
  'src/domain/font-size.js',
  'src/domain/guest-setlist.js',
  'src/domain/import-kind.js',
  'src/domain/import-plan.js',
  'src/domain/library-file-records.js',
  'src/domain/library-file.js',
  'src/domain/page-address.js',
  'src/domain/resume.js',
  'src/domain/nickname.js',
  'src/domain/led-room.js',
  'src/domain/member-room.js',
  'src/domain/room-name.js',
  'src/domain/room-protocol.js',
  'src/domain/room-song.js',
  'src/domain/accent.js',
  'src/domain/backup-reminder.js',
  'src/domain/change-time.js',
  'src/domain/setlists.js',
  'src/domain/song-autofill.js',
  'src/domain/language.js',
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
  'src/ui/keys.js',
  'src/ui/library-actions.js',
  'src/ui/library-import.js',
  'src/ui/library-message.js',
  'src/ui/list-keys.js',
  'src/ui/error-notice.js',
  'src/ui/language.js',
  'src/ui/log.js',
  'src/ui/menu.js',
  'src/ui/keep-focus.js',
  'src/ui/live-question.js',
  'src/ui/led-room-place.js',
  'src/ui/guest-room.js',
  'src/ui/play-queues.js',
  'src/ui/play-room.js',
  'src/ui/play-room-link.js',
  'src/ui/room-questions.js',
  'src/ui/routes.js',
  'src/ui/router.js',
  'src/ui/scroll-keys.js',
  'src/ui/song-draft.js',
  'src/ui/song-note.js',
  'src/ui/share-text.js',
  'src/ui/song-start.js',
  'src/ui/start-room.js',
  'src/ui/from-text-marks.js',
  'src/ui/tag-entry.js',
  'src/ui/tag-chips.js',
  'src/ui/stage.js',
  'src/ui/sync-conflicts.js',
  'src/ui/sync-flow.js',
  'src/ui/sync-sign-in.js',
  'src/ui/tabs.js',
  'src/ui/texts.js',
  'src/ui/texts/cs.js',
  'src/ui/texts/de.js',
  'src/ui/texts/en.js',
  'src/ui/texts/languages.js',
  'src/ui/texts/sk.js',
  'src/ui/wording/artist-name.js',
  'src/ui/wording/day-time.js',
  'src/ui/wording/field-errors.js',
  'src/ui/wording/library-items.js',
  'src/ui/wording/room-messages.js',
  'src/ui/theme.js',
  'src/ui/transpose.js',
  'src/ui/unreadable.js',
  'src/ui/video.js',
  'src/ui/components/action-bar.js',
  'src/ui/components/flag.js',
  'src/ui/components/language-section.js',
  'src/ui/components/ai-prompt-dialog.js',
  'src/ui/components/back-button.js',
  'src/ui/components/checkbox-row.js',
  'src/ui/components/chordpro-sheet.js',
  'src/ui/components/dialog.js',
  'src/ui/components/form-lines.js',
  'src/ui/components/guest-setlist.js',
  'src/ui/components/help-button.js',
  'src/ui/components/import-message.js',
  'src/ui/components/key-chip.js',
  'src/ui/components/led-rooms.js',
  'src/ui/components/link-row.js',
  'src/ui/components/member-room.js',
  'src/ui/components/menu.js',
  'src/ui/components/failure-message.js',
  'src/ui/band-key-flow.js',
  'src/ui/components/band-key-dialog.js',
  'src/ui/components/live-room-section.js',
  'src/ui/components/live-signal.js',
  'src/ui/components/settings-icons.js',
  'src/ui/components/name-dialog.js',
  'src/ui/components/plain-sheet.js',
  'src/ui/components/play-bar.js',
  'src/ui/components/full-screen-toggle.js',
  'src/ui/components/play-icon.js',
  'src/ui/components/play-room.js',
  'src/ui/components/plus-icon.js',
  'src/ui/components/room-dialogs.js',
  'src/ui/components/row-buttons.js',
  'src/ui/components/person-row.js',
  'src/ui/components/right-button.js',
  'src/ui/components/room-controls.js',
  'src/ui/components/search-field.js',
  'src/ui/components/song-row.js',
  'src/ui/components/stage-bar.js',
  'src/ui/components/stage-button.js',
  'src/ui/components/stage-song.js',
  'src/ui/components/song-note.js',
  'src/ui/components/social-links.js',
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
  'src/ui/screens/band-screen.js',
  'src/ui/screens/export-setlists-screen.js',
  'src/ui/screens/export-songs-screen.js',
  'src/ui/screens/join-screen.js',
  'src/ui/screens/play-screen.js',
  'src/ui/screens/room-screen.js',
  'src/ui/screens/setlist-edit-screen.js',
  'src/ui/screens/setlist-screen.js',
  'src/ui/screens/setlists-screen.js',
  'src/ui/screens/settings-screen.js',
  'src/ui/screens/song-form-screen.js',
  'src/ui/screens/song-picker-screen.js',
  'src/ui/screens/song-screen.js',
  'src/ui/screens/songs-screen.js',
  'src/ui/screens/start-room-screen.js',
  'src/ui/views/about-view.js',
  'src/ui/views/band-view.js',
  'src/ui/views/export-setlists-view.js',
  'src/ui/views/export-songs-view.js',
  'src/ui/views/join-view.js',
  'src/ui/views/play-view.js',
  'src/ui/views/room-view.js',
  'src/ui/views/setlist-edit-view.js',
  'src/ui/views/setlist-view.js',
  'src/ui/views/setlists-view.js',
  'src/ui/views/settings-view.js',
  'src/ui/views/song-form-view.js',
  'src/ui/views/song-picker-view.js',
  'src/ui/views/song-view.js',
  'src/ui/views/songs-view.js',
  'src/ui/views/start-room-view.js',
  'src/ui/swipe.js',
  'src/ui/update-notice.js',
  'src/ui/wake-lock.js',
  'page-top.js',
  'theme-start.js',
  'styles/about-screen.css',
  'styles/ai-prompt.css',
  'styles/band-screen.css',
  'styles/room-screens.css',
  'styles/base.css',
  'styles/components.css',
  'styles/export-setlists-screen.css',
  'styles/export-songs-screen.css',
  'styles/fonts.css',
  'styles/forms.css',
  'styles/lists.css',
  'styles/play-screen.css',
  'styles/play-room.css',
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
  'assets/icons/favicon-48.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
];

const SCOPE = new URL('./', self.location).href;
const PAGES = new Set(FILES.filter((file) => file.endsWith('.html')));

/**
 * The page of FILES an address names, by the rule of the host (Cloudflare's static
 * assets), so a link of any form works offline (user-guide.md, Offline): a path
 * ending in '/' is index.html of that folder ('' → 'index.html', 'guide/' →
 * 'guide/index.html'); a path without an extension is that .html file, or else
 * index.html of that folder ('guide/sk' → 'guide/sk.html', 'guide' →
 * 'guide/index.html'); a path with .html is the file itself.
 * @param {string} path the address's path relative to SCOPE, without the query
 * @returns {string | null} the page, or null when the address names none
 */
function pageOf(path) {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const forms = name === '' ? [`${path}index.html`] : name.includes('.') ? [path] : [`${path}.html`, `${path}/index.html`];
  return forms.find((form) => PAGES.has(form)) ?? null;
}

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
  const query = url.search;
  url.search = ''; // e.g. './?sw' (see src/data/app-version.js) is the start page too
  url.hash = ''; // a worker sees the fragment of a navigation ('terms/#privacy'); the page is the same
  const page = url.href.startsWith(SCOPE) ? pageOf(url.href.slice(SCOPE.length)) : null;
  // A folder's page asked without its slash ('guide'): to the slash first, as the host
  // does, so the page's relative links ('guide.css') resolve inside the folder.
  if (page?.endsWith('/index.html') && !url.href.endsWith('/') && !url.href.endsWith('.html')) {
    event.respondWith(Response.redirect(`${url.href}/${query}`, 307));
    return;
  }
  const key = page ?? request;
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
