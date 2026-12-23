// Accent colours (product spec settings.md, "Accent colour (M201)"; design guidelines,
// Contrast): every value of domain/accent.js has its colours in styles/tokens.css (Orange
// in :root, the others in their own block), and in the light and the dark theme each
// passes the contrast the guidelines ask: text-sized uses (chords, the key chip, text on
// a filled button at both ends of its blend, a fill as outline text) at least 4.5 : 1,
// the focus ring and the marks at least 3 : 1. The song being played (T-238) is told from
// the other rows by its background, and its texts read on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCENTS, DEFAULT_ACCENT } from '../../../app/src/domain/accent.js';

const css = readFileSync(new URL('../../../app/styles/tokens.css', import.meta.url), 'utf8');
const NAMES = ['accent', 'chord', 'tint', 'fill', 'fill-end'];

// The custom properties declared in the first block that opens with `opening {`.
function block(opening) {
  const start = css.indexOf(`${opening} {`);
  assert.notEqual(start, -1, `no block ${opening}`);
  const body = css.slice(start + opening.length + 2, css.indexOf('}', start)).replace(/\/\*.*?\*\//gs, '');
  return Object.fromEntries([...body.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]));
}

// The page colours of a theme, read from the theme's own block.
const PAGE = { light: block(':root'), dark: block(':root[data-theme="dark"]') };

// WCAG relative luminance and contrast ratio of two #rrggbb colours.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const colours = (accent) => (accent === DEFAULT_ACCENT ? PAGE.light : block(`:root[data-accent="${accent}"]`));

test('every accent colour has all its values in both themes, and no colour is there twice', () => {
  for (const accent of ACCENTS) {
    const values = colours(accent);
    for (const theme of ['light', 'dark']) {
      for (const name of NAMES) assert.match(values[`--${theme}-${name}`] ?? '', /^#[0-9a-f]{6}$/i, `${accent} --${theme}-${name}`);
    }
  }
  const blocks = [...css.matchAll(/:root\[data-accent="([a-z]+)"\]/g)].map((match) => match[1]);
  assert.deepEqual(blocks, ACCENTS.filter((accent) => accent !== DEFAULT_ACCENT));
});

test('every accent colour passes the contrast of the guidelines in both themes', () => {
  for (const accent of ACCENTS) {
    const values = colours(accent);
    for (const theme of ['light', 'dark']) {
      const get = (name) => values[`--${theme}-${name}`];
      const { '--color-bg': bg, '--color-surface': surface, '--color-on-accent': onAccent } = PAGE[theme];
      const pairs = [
        ['chord on tint (key chip)', get('chord'), get('tint'), 4.5],
        ['chord on surface', get('chord'), surface, 4.5],
        ['chord on bg', get('chord'), bg, 4.5],
        ['on-accent on fill', onAccent, get('fill'), 4.5],
        ['on-accent on fill end', onAccent, get('fill-end'), 4.5],
        ['fill on surface (outline button)', get('fill'), surface, 4.5],
        ['accent on bg (focus ring)', get('accent'), bg, 3],
      ];
      for (const [pair, a, b, least] of pairs) {
        const ratio = contrast(a, b);
        assert.ok(ratio >= least, `${accent}, ${theme}: ${pair} is ${ratio.toFixed(2)} : 1, needs ${least}`);
      }
    }
  }
});

// Rule (T-238): the row of the song being played stands apart from the others in a dark club
// too. 1.35 : 1 is a floor between the tint it had (1.04 to 1.18) and the look the CEO chose.
test('the row of the song being played stands out in every accent colour', () => {
  const mixed = (a, b, share) => `#${[1, 3, 5].map((index) => {
    const [x, y] = [a, b].map((hex) => parseInt(hex.slice(index, index + 2), 16));
    return Math.round(x * share + y * (1 - share)).toString(16).padStart(2, '0');
  }).join('')}`;
  for (const accent of ACCENTS) {
    for (const theme of ['light', 'dark']) {
      const { '--color-surface': surface, '--color-ink': ink, '--now-mix': mix } = PAGE[theme];
      const now = mixed(colours(accent)[`--${theme}-accent`], surface, parseInt(mix, 10) / 100);
      assert.ok(contrast(now, surface) >= 1.35, `${accent}, ${theme}: the row is ${contrast(now, surface).toFixed(2)} : 1`);
      assert.ok(contrast(ink, now) >= 4.5, `${accent}, ${theme}: its text is ${contrast(ink, now).toFixed(2)} : 1`);
    }
  }
});

// The swatches of the Settings picker (styles/settings-screen.css) are pictures of the
// colours: a colour of its own shows its light accent (Graphite a lighter grey, so it
// reads on the dark surface too), a pair its light fill (deep) and the end of its dark blend (light).
test('the swatch of every accent colour shows its colours', () => {
  const swatches = readFileSync(new URL('../../../app/styles/settings-screen.css', import.meta.url), 'utf8');
  for (const accent of ACCENTS) {
    const match = new RegExp(`\\.accent-choice__swatch--${accent} \\{ --swatch-deep: (#[0-9a-f]{6}); --swatch-light: (#[0-9a-f]{6}); \\}`).exec(swatches);
    assert.ok(match, `no swatch for ${accent}`);
    const values = colours(accent);
    const pair = values['--light-fill-end'] !== values['--light-fill'];
    const expected = pair ? [values['--light-fill'], values['--dark-fill-end']]
      : accent === 'graphite' ? ['#64748b', '#64748b'] : [values['--light-accent'], values['--light-accent']];
    assert.deepEqual([match[1], match[2]], expected, accent);
  }
});
