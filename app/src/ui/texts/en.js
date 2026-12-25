// The English texts of the app (product spec languages.md, ADR P-0017): the source of
// every other language and the text shown where a translation is missing. Only keys and
// values, no code and no HTML.
//
// - A key is `<area>.<what>`, one per line; `common.` holds the words shared by many screens.
// - `{name}` is a placeholder the app fills in; keep it in every translation.
// - A text with a count is an object with one text per plural form, chosen by `count`:
//   { one: '{count} song', other: '{count} songs' }.
// A comment above a key tells the translator where the text shows, when it is not clear.

export default {
  // Words shared by many screens.
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.close': 'Close',

  // The bar at the bottom of the Songs, Setlists and Band screens; `label` is its name, not seen.
  'tabs.label': 'Main',
  'tabs.songs': 'Songs',
  'tabs.setlists': 'Setlists',
  'tabs.band': 'Band',

  // The About screen.
  'about.pitch': 'Your songs and setlists, ready for the stage.',
  'about.author': 'Made by Slavomir Hudak · Halite Studios',
  'about.version': 'Version {version}',
  'about.guide.title': 'User guide',
  'about.guide.note': 'New here? Learn how to use Setlist.',
  'about.guide.open': 'Open',
  'about.links': 'Links',
  'about.homepage': 'Homepage',
  'about.terms': 'Terms and privacy',
  'about.feedback': 'Feedback',
  // Followed by the e-mail address on its own line.
  'about.feedback.label': 'A problem, a question or an idea:',
  'about.copy': 'Copy address',
  'about.copied': 'Copied',
  'about.copyFailed': 'Could not copy. Select the address and copy it.',
  'about.note': 'Free and open source under the MIT license. Your songs stay on this device unless you share or sync them.',
};
