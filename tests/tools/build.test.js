// Unit tests of the build of the published folder (tools/build.js), environments.md
// (M103): the prod folder is app/ byte for byte plus _headers; a preview has the same
// files, a VERSION with the commit, the strip with the pull request's number,
// and every file of the offline list; the workflows that run Wrangler use one version of it.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { build, parseArgs, previewStrip, withCommitVersion, withPreviewStrip, HEADERS, NOINDEX_HEADER } from '../../tools/build.js';
import { offlineFilesOf, versionOf } from '../../tools/check.js';

const APP = 'app';
const COMMIT = 'fd0240d1c2b3a4958677a8b9c0d1e2f3a4b5c6d7';
let dir;

before(() => { dir = mkdtempSync(join(tmpdir(), 'setlist-build-')); });
after(() => rmSync(dir, { recursive: true, force: true }));

/** Lists all files under a folder, relative to it, sorted. */
function filesOf(root) {
  return readdirSync(root, { recursive: true })
    .map((path) => join(root, path))
    .filter((path) => statSync(path).isFile())
    .map((path) => relative(root, path).split('\\').join('/'))
    .sort();
}

const appFiles = filesOf(APP);
const changed = (out, files) => files.filter((path) => !readFileSync(join(APP, path)).equals(readFileSync(join(out, path))));

// Rule: the prod app is exactly the app in the repository: no file changed, only the
// response headers added.
test('prod copies app/ unchanged and adds only _headers', () => {
  const out = join(dir, 'prod');
  build(parseArgs(['prod', out]));
  assert.deepEqual(filesOf(out), [...appFiles, '_headers'].sort());
  assert.deepEqual(changed(out, appFiles), []);
  assert.doesNotMatch(readFileSync(join(out, 'index.html'), 'utf8'), /preview-strip/);
});

// Rules: no page of another site shows the app in a frame, and a browser never guesses
// the type of a file; the prod app is indexable, so its headers have no noindex.
test('prod: _headers forbids frames and type guessing for every file, without noindex', () => {
  const out = join(dir, 'prod-headers');
  build(parseArgs(['prod', out]));
  assert.equal(
    readFileSync(join(out, '_headers'), 'utf8'),
    "/*\n  Content-Security-Policy: frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n",
  );
});

// Rules: every push to a pull request is a new version of its preview; every file of
// a preview is served with the headers of prod and noindex; the offline file list stays valid.
test('preview: VERSION gets the commit, every page the strip, _headers adds noindex, nothing else changes', () => {
  const out = join(dir, 'preview');
  build(parseArgs(['preview', out, '--commit', COMMIT, '--pr', '212']));
  assert.deepEqual(filesOf(out), [...appFiles, '_headers'].sort());
  const pages = appFiles.filter((file) => file.endsWith('.html'));
  assert.ok(['index.html', 'guide/index.html', 'terms/index.html'].every((page) => pages.includes(page)), 'the app, the user guide and the terms are pages');
  assert.deepEqual(changed(out, appFiles), [...pages, 'sw.js'].sort());
  for (const file of pages) {
    const page = readFileSync(join(out, file), 'utf8');
    assert.equal(page, withPreviewStrip(readFileSync(join(APP, file), 'utf8'), 212), file);
    assert.equal(page.match(/class="preview-strip"/g)?.length, 1, `${file}: the strip once`);
    assert.match(page, /<body>\s*<a class="preview-strip"/, `${file}: the strip is the first thing of the page`);
    assert.doesNotMatch(page, /<script(?![^>]*\ssrc=)[^>]*>/, `${file}: no inline script (the CSP forbids them)`);
  }
  const version = versionOf(readFileSync(join(APP, 'sw.js'), 'utf8'));
  assert.equal(versionOf(readFileSync(join(out, 'sw.js'), 'utf8')), `${version}+fd0240d`);
  assert.equal(readFileSync(join(out, '_headers'), 'utf8'), HEADERS + NOINDEX_HEADER);
  assert.match(NOINDEX_HEADER, /^ {2}X-Robots-Tag: noindex\n$/);
  for (const file of offlineFilesOf(readFileSync(join(out, 'sw.js'), 'utf8'))) {
    assert.ok(appFiles.includes(file), `${file} of the offline list exists in the preview`);
  }
});

test('the build refuses a folder that exists already', () => {
  assert.throws(() => build(parseArgs(['prod', dir])), /exists already/);
});

test('withCommitVersion edits only VERSION and needs one', () => {
  const source = "// Worker.\nconst VERSION = '2026.12.12.3';\nconst CACHE = `setlist-${VERSION}`;\n";
  assert.equal(withCommitVersion(source, 'abcdef1234'), source.replace('2026.12.12.3', '2026.12.12.3+abcdef1'));
  assert.throws(() => withCommitVersion('// No version.\n', 'abcdef1'), /no VERSION/);
});

// Rule: every screen of a preview shows the strip with the pull request's number.
test('previewStrip links the pull request and withPreviewStrip puts it at the top of any page', () => {
  assert.match(previewStrip(212), /^<a class="preview-strip" href="https:\/\/github\.com\/besnik\/setlist\/pull\/212" target="_blank" rel="noopener" style="[^"<>]+">Preview - GitHub PR-212<\/a>$/);
  assert.match(previewStrip(212), /min-height:44px/, 'a touch target of at least 44 px');
  const app = '  <body>\n    <main id="app"></main>\n  </body>\n';
  assert.equal(withPreviewStrip(app, 7), `  <body>\n    ${previewStrip(7)}\n    <main id="app"></main>\n  </body>\n`);
  const guide = '  <body>\n    <main class="guide"><h1>Guide</h1></main>\n  </body>\n';
  assert.equal(withPreviewStrip(guide, 7), `  <body>\n    ${previewStrip(7)}\n    <main class="guide"><h1>Guide</h1></main>\n  </body>\n`);
  assert.throws(() => withPreviewStrip('<main></main>', 7), /no <body> tag/);
});

test('parseArgs accepts the two modes and refuses anything else', () => {
  assert.deepEqual(parseArgs(['prod', '_site']), { mode: 'prod', out: '_site', commit: null, pr: null });
  assert.deepEqual(parseArgs(['preview', '_site', '--commit', 'abcdef1', '--pr', '212']), { mode: 'preview', out: '_site', commit: 'abcdef1', pr: 212 });
  assert.throws(() => parseArgs([]), /Usage/);
  assert.throws(() => parseArgs(['test', '_site']), /Usage/);
  assert.throws(() => parseArgs(['prod']), /Usage/);
  assert.throws(() => parseArgs(['prod', '_site', '--commit', 'abcdef1']), /Unknown argument/);
  assert.throws(() => parseArgs(['preview', '_site', '--pr', '212']), /needs --commit/);
  assert.throws(() => parseArgs(['preview', '_site', '--commit', 'main; rm -rf /', '--pr', '212']), /needs --commit/);
  assert.throws(() => parseArgs(['preview', '_site', '--commit', 'abcdef1']), /needs --pr/);
  assert.throws(() => parseArgs(['preview', '_site', '--commit', 'abcdef1', '--pr', '<b>1</b>']), /needs --pr/);
  assert.throws(() => parseArgs(['preview', '_site', '--commit', 'abcdef1', '--pr', '0']), /needs --pr/);
  assert.throws(() => parseArgs(['prod', '_site', '--pr', '212']), /Unknown argument/);
  assert.throws(() => parseArgs(['prod', '_site', '--noindex']), /Unknown argument/);
  assert.throws(() => parseArgs(['preview', '_site', '--noindex', '--commit', 'abcdef1', '--pr', '212']), /Unknown argument/);
});


// Wrangler runs by npx at an exact version written in three workflows and in
// package.json (`npm run server`); they must agree.
test('the workflows and npm run server use one Wrangler version', () => {
  const versions = ['.github/workflows/ci.yml', '.github/workflows/deploy.yml', '.github/workflows/preview-delete.yml', 'package.json']
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/wrangler@(\d+\.\d+\.\d+)/g)].map((match) => match[1]));
  assert.equal(versions.length, 4);
  assert.equal(new Set(versions).size, 1, `one version everywhere, found ${[...new Set(versions)].join(', ')}`);
});
