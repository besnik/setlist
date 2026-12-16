// The first picture of the app in the chosen theme (product spec settings.md, "Theme
// (M101)"; ARCHITECTURE.md, "Theme"). A standalone classic script outside the layers,
// loaded by index.html in <head> before the stylesheets: it runs before the first
// picture, where the app's modules (src/main.js) run only after it. The
// Content-Security-Policy forbids inline scripts, so it is a file. It imports nothing
// and nothing imports it.
//
// It reads the stored choice (the key of data/settings-repository.js) and, for Light
// or Dark, sets data-theme on <html> (styles/tokens.css) and lets only that theme's
// <meta name="theme-color"> apply. The same as applyTheme in src/ui/theme.js, which
// applies the stored choice again once the app runs, so when this script cannot run
// the app still starts in the system's colors and then takes the choice.
//
// The accent colour (settings.md, "Accent colour (M201)") the same way: a stored value
// other than Orange is set as data-accent on <html>, which picks its colours in
// styles/tokens.css (the list below is ACCENTS of src/domain/accent.js, kept in sync by
// a unit test), so the first picture has no flash of orange.

(() => {
  const ACCENTS = ['blue', 'teal', 'violet', 'pink', 'graphite', 'ocean', 'forest', 'sunset', 'berry'];
  let theme = null;
  let accent = null;
  try {
    theme = window.localStorage?.getItem('setlist.theme') ?? null;
    accent = window.localStorage?.getItem('setlist.accent') ?? null;
  } catch (error) {
    // Storage refused (blocked site data): the system's colors, as with Automatic. Any
    // other error is a bug and is not hidden; the app still starts and applies the choice.
    if (error?.name !== 'SecurityError') throw error;
  }
  if (ACCENTS.includes(accent)) document.documentElement.dataset.accent = accent;
  if (theme !== 'light' && theme !== 'dark') return;
  document.documentElement.dataset.theme = theme;
  for (const meta of document.querySelectorAll('meta[name="theme-color"][data-scheme]')) {
    meta.media = meta.dataset.scheme === theme ? 'all' : 'not all';
  }
})();
