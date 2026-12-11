// App shell (product spec app-shell.md, UX; settings.md, "Theme (M101)"): the browser's
// own bar matches the page. <meta name="theme-color"> cannot use var(), so its hex
// values must stay in sync with --color-bg in styles/tokens.css for both themes; and
// the dark values are written twice in tokens.css (a chosen Dark and Automatic with a
// dark system), so the two lists must stay equal.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../../app/${path}`, import.meta.url), 'utf8');

// The declarations of the first block that opens with `opening {`, in order.
function declarations(css, opening) {
  const start = css.indexOf(`${opening} {`);
  assert.notEqual(start, -1, `no block ${opening}`);
  const body = css.slice(start + opening.length + 2, css.indexOf('}', start));
  return body.split(';').map((line) => line.replace(/\/\*.*?\*\//gs, '').trim()).filter(Boolean);
}

test('theme-color matches --color-bg in light and dark', () => {
  const html = read('index.html');
  const css = read('styles/tokens.css');
  const light = declarations(css, ':root').find((line) => line.startsWith('--color-bg:')).split(':')[1].trim();
  const dark = declarations(css, ':root[data-theme="dark"]').find((line) => line.startsWith('--color-bg:')).split(':')[1].trim();
  const meta = (scheme) =>
    new RegExp(`<meta name="theme-color" content="(#[0-9a-f]+)" media="\\(prefers-color-scheme: ${scheme}\\)" data-scheme="${scheme}">`, 'i')
      .exec(html)?.[1].toLowerCase();

  assert.equal(meta('light'), light.toLowerCase());
  assert.equal(meta('dark'), dark.toLowerCase());
});

test('the dark values are the same for a chosen Dark and for Automatic with a dark system', () => {
  const css = read('styles/tokens.css');
  const chosen = declarations(css, ':root[data-theme="dark"]');
  const system = declarations(css, '  :root:not([data-theme])');
  assert.ok(chosen.length > 10);
  assert.deepEqual(system, chosen);
});
