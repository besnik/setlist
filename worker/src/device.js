// What opened the app (usage-statistics.md, *Openings of the app*; T-292): the kind of
// device, the system and the browser, by name only, from the header `User-Agent`. Pure
// rules, without the runtime's modules. The names are kept in the statistics, so a
// renamed one splits its numbers in two.
//
// A header may name several browsers (Edge says `Chrome` and `Safari` too), so the first
// pattern that fits wins. An iPad in its default setting says that it is a Mac.

/** The name of what no pattern fits. */
export const OTHER = 'other';

const DEVICES = [
  ['tablet', /iPad|Tablet|Android(?!.*Mobile)/],
  ['phone', /iPhone|iPod|Mobile/],
  ['computer', /Windows|Macintosh|CrOS|Linux/],
];

const SYSTEMS = [
  ['iPadOS', /iPad/],
  ['iOS', /iPhone|iPod/],
  ['Android', /Android/],
  ['Windows', /Windows/],
  ['macOS', /Macintosh/],
  ['ChromeOS', /CrOS/],
  ['Linux', /Linux/],
];

const BROWSERS = [
  ['Edge', /\bEdg(?:A|iOS)?\//],
  ['Opera', /\b(?:OPR|OPT|OPiOS)\//],
  ['Samsung Internet', /\bSamsungBrowser\//],
  ['Firefox', /\b(?:Firefox|FxiOS)\//],
  ['Chrome', /\b(?:Chrome|CriOS)\//],
  // An app on the home screen of an iPhone or iPad names no browser; it is Safari's.
  ['Safari', /\bVersion\/.*\bSafari\/|iPhone|iPad|iPod/],
];

/** The name of the first pattern that fits the text. */
const nameIn = (patterns, text) => patterns.find(([, pattern]) => pattern.test(text))?.[0] ?? OTHER;

/**
 * Reads what a browser says about itself.
 * @param {string | null} userAgent the header `User-Agent`
 * @returns {{ device: string, system: string, browser: string }}
 */
export function deviceOf(userAgent) {
  const text = userAgent ?? '';
  return { device: nameIn(DEVICES, text), system: nameIn(SYSTEMS, text), browser: nameIn(BROWSERS, text) };
}
