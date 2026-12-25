// The top of a static page, the guide or Terms and privacy: the Back link and the language
// switch (user-guide.md and terms-and-privacy.md, "Opening and leaving it" and "Languages";
// T-199, T-274). A standalone classic script at the root of app/, like theme-start.js: it
// imports nothing and nothing imports it; the pages load it with `defer`. The CSP forbids
// inline scripts, so it is a file. Without it both controls work as plain links.
//
// Back goes back in the history, like the browser's Back button, when the page was
// opened from the app or from the Halite Studios website (the landing page). Otherwise
// (a direct link, a search engine, no referrer sent, no history) the link's own
// href="../" opens the app, as it also does when this script does not run.
//
// The switch does not count for Back: the other language takes the place of this page in
// the history. The new page's referrer is then this page, so where the reader came from
// is handed over in sessionStorage, by the folder both languages share.

(() => {
  const folder = location.pathname.replace(/[^/]*$/, '');
  const KEY = `setlist.openedFrom:${folder}`;
  const switcher = document.querySelector('.guide-languages');

  /** Runs a use of sessionStorage; null when the browser refuses it: Back then opens the app. */
  function withStorage(use) {
    try {
      return use(window.sessionStorage);
    } catch (error) {
      if (error?.name !== 'SecurityError' && error?.name !== 'QuotaExceededError') throw error;
      return null;
    }
  }

  /** True when the page was opened from the app (same host) or from the studio website. */
  function fromSetlist() {
    if (!document.referrer || history.length < 2) return false;
    const { hostname, pathname } = new URL(document.referrer);
    const switched = hostname === location.hostname && pathname.replace(/[^/]*$/, '') === folder;
    if (switched) return withStorage((storage) => storage.getItem(KEY)) === 'setlist';
    return hostname === location.hostname || hostname.endsWith('.halitestudios.workers.dev');
  }

  document.querySelector('.guide-back')?.addEventListener('click', (event) => {
    if (!fromSetlist()) return;
    event.preventDefault();
    history.back();
  });

  switcher?.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    // With a key held the browser opens a new tab or window: that one starts on its own.
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const from = fromSetlist() ? 'setlist' : 'elsewhere';
    withStorage((storage) => storage.setItem(KEY, from));
    event.preventDefault();
    location.replace(link.href);
  });

  // The open list closes like a menu: with a tap outside it and with Escape. On the whole
  // page and not with `click`: Safari on iPhone sends no click for a tap on plain text, and
  // gives a tapped summary no focus.
  document.addEventListener('pointerdown', (event) => {
    if (switcher && !switcher.contains(event.target)) switcher.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !switcher?.open) return;
    if (switcher.contains(document.activeElement)) switcher.querySelector('summary').focus();
    switcher.open = false;
  });
})();
