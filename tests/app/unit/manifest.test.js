// Install (product spec install-offline.md, "Install", "Permanent identity" and "App
// icon and install"): the web app manifest, its icons and the iPhone tags, read from
// the files — no browser needed. That the browser reads the manifest without errors
// is checked by tests/app/e2e/install.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const APP = new URL('../../../app/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', APP), 'utf8'));
const html = readFileSync(new URL('index.html', APP), 'utf8');

/** Width and height of a PNG, read from its IHDR header. */
function pngSize(buffer) {
  assert.equal(buffer.subarray(1, 4).toString('latin1'), 'PNG');
  return `${buffer.readUInt32BE(16)}x${buffer.readUInt32BE(20)}`;
}

// Rules (Permanent identity): id, scope and start_url all resolve to the folder of the
// manifest — the root on Cloudflare and in development, or any folder
// (environments.md, Addresses). Changing id later would create a second app on the user's device.
test('the manifest has the permanent id, scope and start address', () => {
  for (const folder of ['https://example.test/setlist/app/', 'https://example.test/']) {
    for (const name of ['id', 'scope', 'start_url']) {
      assert.equal(new URL(manifest[name], `${folder}manifest.webmanifest`).href, folder, `${name} at ${folder}`);
    }
  }
});

// Rules (Install): the installed app is called "Setlist", opens in its own window,
// starts with a dark splash and has no theme_color (the meta tags follow the theme).
test('the manifest names the app and opens it in its own window', () => {
  assert.equal(manifest.name, 'Play Setlist');
  assert.equal(manifest.short_name, 'Setlist');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.background_color, '#0e1013');
  assert.equal('theme_color' in manifest, false);
  assert.equal('orientation' in manifest, false);
});

// Rule (App icon): 192 and 512 px icons for browsers, a 512 px maskable icon for
// Android; every icon exists and has the size the manifest states.
test('the manifest icons exist and have the stated sizes', () => {
  const purposes = manifest.icons.map((icon) => `${icon.sizes} ${icon.purpose}`);
  for (const wanted of ['192x192 any', '512x512 any', '512x512 maskable']) assert.ok(purposes.includes(wanted), wanted);
  for (const icon of manifest.icons) {
    assert.doesNotMatch(icon.src, /^(\/|[a-z]+:)/i, `${icon.src}: icon paths are relative, so they work at the root and in any folder`);
    assert.equal(icon.type, 'image/png');
    assert.equal(pngSize(readFileSync(new URL(icon.src, APP))), icon.sizes, icon.src);
  }
});

// Rule (App icon): the browser tab shows the small logo.
test('the page has the icon for the browser tab', () => {
  const icon = /<link rel="icon" href="([^"]+)" sizes="([^"]+)">/.exec(html);
  assert.ok(icon, 'icon');
  assert.equal(pngSize(readFileSync(new URL(icon[1], APP))), icon[2]);
});

// Rules (Install): the page links the manifest; on the iPhone, Add to Home Screen uses
// the 180 px icon and the name "Setlist".
test('the page links the manifest and has the iPhone home screen icon and title', () => {
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  const icon = /<link rel="apple-touch-icon" href="([^"]+)">/.exec(html);
  assert.ok(icon, 'apple-touch-icon');
  assert.equal(pngSize(readFileSync(new URL(icon[1], APP))), '180x180');
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="Setlist">/);
});
