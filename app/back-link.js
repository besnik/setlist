// The Back link of the guide and the Terms and privacy page (user-guide.md and
// terms-and-privacy.md, "Opening and leaving it"; T-199). A standalone classic script
// at the root of app/, like theme-start.js: it imports nothing and nothing imports it;
// the pages load it with `defer`. The CSP forbids inline scripts, so it is a file.
//
// Back goes back in the history, like the browser's Back button, when the page was
// opened from the app or from the Halite Studios website (the landing page). Otherwise
// (a direct link, a search engine, no referrer sent, no history) the link's own
// href="../" opens the app, as it also does when this script does not run.

const link = document.querySelector('.guide-back');

/** True when the page was opened from the app (same host) or from the studio website. */
function fromSetlist() {
  if (!document.referrer || history.length < 2) return false;
  const { hostname } = new URL(document.referrer);
  return hostname === location.hostname || hostname.endsWith('.halitestudios.workers.dev');
}

link?.addEventListener('click', (event) => {
  if (!fromSetlist()) return;
  event.preventDefault();
  history.back();
});
